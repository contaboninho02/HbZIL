// Checkout embutido: monta a URL do iframe de pagamento.
// O cliente permanece em hoverboardbrasil.com.br/checkout o tempo todo —
// frete, cupom, PIX e cartão são responsabilidade do checkout dentro do iframe.
import type { CartItem } from "@/stores/cartStore";
import { getStoredMarketingParams } from "@/lib/external-checkout";
import { getEffectiveAttribution } from "@/lib/attribution";
import { getIdentity } from "@/lib/journey-tracker";
import { getCheckoutVariantTitle, removeDefaultTitleSuffix } from "@/lib/variant-title";

import { CHECKOUT_ORIGIN, CHECKOUT_STORE_ID, CHECKOUT_PAYLOAD_KEY, CHECKOUT_TRACKING_KEYS, mergeCheckoutParameters } from "./checkout-payload";
export { CHECKOUT_ORIGIN, CHECKOUT_STORE_ID } from "./checkout-payload";

export type CheckoutCartItem = {
  id: string | number;
  variant_id?: string | number;
  quantity: number;
  title: string;
  variant_title?: string;
  price: number; // preço FINAL unitário em reais, ex.: 569.9
  image?: string;
};

export interface CheckoutTotals {
  subtotal?: number;
  discount?: number;
  discount_label?: string;
  total?: number;
}

export function buildCheckoutEmbedUrl(
  items: CheckoutCartItem[],
  totals?: CheckoutTotals,
): string {
  const payload = items.map((i) => {
    const variantTitle = getCheckoutVariantTitle(undefined, i.variant_title);
    return {
      id: String(i.id),
      variant_id: String(i.variant_id ?? i.id),
      quantity: Math.max(1, Number(i.quantity) || 1),
      title: removeDefaultTitleSuffix(i.title),
      variant_title: variantTitle,
      price: Number(i.price),
      image: i.image ?? "",
    };
  });

  // base64 UTF-8-safe (precisa suportar acentos: ç, ã, á...)
  const cartB64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));

  const params = new URLSearchParams({
    embed: "1",
    storeId: CHECKOUT_STORE_ID,
    cart: cartB64,
    external: "1",
  });

  // Totais: envie sempre que a loja aplicar desconto/promoção, para o checkout usar o valor exato
  if (totals?.subtotal != null) params.set("subtotal", String(totals.subtotal));
  if (totals?.discount != null && totals.discount > 0) {
    params.set("discount", String(totals.discount));
    if (totals.discount_label) params.set("discount_label", totals.discount_label);
  }
  if (totals?.total != null) params.set("total", String(totals.total));

  // Parâmetros de marketing capturados na landing (gclid, utm_*, referrer...)
  const marketing = getStoredMarketingParams();
  for (const [k, v] of Object.entries(marketing)) {
    if (v) params.set(k, v);
  }

  // Identidade da jornada + atribuição completa: permite ao checkout amarrar
  // o pedido exatamente à mesma sessão/campanha registrada no site.
  const identity = getIdentity();
  if (identity.visitor_id) params.set("visitor_id", identity.visitor_id);
  if (identity.site_session_id) params.set("site_session_id", identity.site_session_id);
  if (identity.journey_id) params.set("journey_id", identity.journey_id);
  for (const [k, v] of Object.entries(getEffectiveAttribution())) {
    if (v && !params.has(k)) params.set(k, String(v));
  }

  // Current landing parameters win over older stored attribution.
  const current = new URLSearchParams(window.location.search);
  for (const key of CHECKOUT_TRACKING_KEYS) {
    const value = current.get(key);
    if (value) params.set(key, value);
  }
  const merged = mergeCheckoutParameters(JSON.stringify(Object.fromEntries(params)), "", document.cookie);
  return `${CHECKOUT_ORIGIN}/checkout?${merged.toString()}`;
}

/** Extrai o ID numérico de um gid GraphQL da Shopify. */
function numericVariantId(gid: string): string {
  const match = gid.match(/(\d+)(?!.*\d)/);
  return match?.[1] ?? gid;
}

/** Converte o item do carrinho da loja para o formato do checkout. */
export function cartItemToCheckoutItem(item: CartItem): CheckoutCartItem {
  const id = numericVariantId(item.variantId);
  const product = item.product.node;

  // Cor/variante escolhida: prioriza as opções selecionadas (ex.: "Cor: Rosa")
  // e cai para o título da variante. O checkout recebe o valor explícito.
  const variantTitle = getCheckoutVariantTitle(item.selectedOptions, item.variantTitle);

  return {
    id,
    variant_id: id,
    quantity: item.quantity,
    // Título com a cor embutida garante que o checkout sempre exiba a variante.
    title: variantTitle
      ? `${removeDefaultTitleSuffix(product.title)} - ${variantTitle}`
      : removeDefaultTitleSuffix(product.title),
    variant_title: variantTitle,
    price: parseFloat(item.price.amount),
    image:
      product.variants.edges.find((v) => v.node.id === item.variantId)?.node.image?.url ??
      product.images.edges[0]?.node.url ??
      "",
  };
}

// Compra direta (botão "Comprar"): o item não entra no carrinho —
// fica guardado aqui apenas até a página /checkout abrir.
const DIRECT_ITEM_KEY = "hb_direct_checkout_item";
const DIRECT_ITEM_TTL_MS = 30 * 60 * 1000;

export function stashDirectCheckoutItem(item: CheckoutCartItem): void {
  try {
    sessionStorage.setItem(DIRECT_ITEM_KEY, JSON.stringify({ ts: Date.now(), item }));
  } catch {
    /* noop */
  }
}

export function readDirectCheckoutItem(): CheckoutCartItem | null {
  try {
    const raw = sessionStorage.getItem(DIRECT_ITEM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts?: number; item?: CheckoutCartItem };
    if (!parsed.item || !parsed.ts || Date.now() - parsed.ts > DIRECT_ITEM_TTL_MS) {
      sessionStorage.removeItem(DIRECT_ITEM_KEY);
      return null;
    }
    return parsed.item;
  } catch {
    return null;
  }
}

export function clearDirectCheckoutItem(): void {
  try {
    sessionStorage.removeItem(DIRECT_ITEM_KEY);
  } catch {
    /* noop */
  }
}

/** Store the exact iframe parameters before navigating to the clean local URL. */
export function stashCheckoutItems(items: CheckoutCartItem[], totals?: CheckoutTotals): void {
  const params = new URL(buildCheckoutEmbedUrl(items, totals)).searchParams;
  sessionStorage.setItem(CHECKOUT_PAYLOAD_KEY, JSON.stringify(Object.fromEntries(params)));
}

export function readCheckoutParameters(): URLSearchParams {
  let raw: string | null = null;
  try { raw = sessionStorage.getItem(CHECKOUT_PAYLOAD_KEY); } catch { /* URL/cart fallback */ }
  return mergeCheckoutParameters(raw, window.location.search, document.cookie);
}

export function clearCheckoutPayload(): void {
  try { sessionStorage.removeItem(CHECKOUT_PAYLOAD_KEY); } catch { /* noop */ }
}
