import type { CartItem } from "@/stores/cartStore";
import { getCheckoutVariantTitle, removeDefaultTitleSuffix } from "@/lib/variant-title";
import { getEffectiveAttribution } from "@/lib/attribution";
import { getIdentity } from "@/lib/journey-tracker";

import { CHECKOUT_ORIGIN, CHECKOUT_STORE_ID } from "./checkout-payload";
export const EXTERNAL_CHECKOUT_URL = `${CHECKOUT_ORIGIN}/checkout`;
export const EXTERNAL_STORE_ID = CHECKOUT_STORE_ID;

const MARKETING_KEYS = [
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
  "ttclid",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "src",
  "sck",
] as const;

type MarketingKey = (typeof MARKETING_KEYS)[number];

const storageKey = (k: MarketingKey) => `checkout_${k}`;

/**
 * Captura gclid, fbclid, ttclid, utm_* e outros parâmetros de
 * marketing da URL atual e persiste no localStorage.
 * Também salva o referrer original (cross-domain) e a URL atual.
 */
export function captureMarketingParams(): void {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    for (const key of MARKETING_KEYS) {
      const value = params.get(key);
      if (value) {
        localStorage.setItem(storageKey(key), value);
      }
    }
    // Persistir referrer cross-domain (se não for do próprio domínio)
    const referrer = document.referrer;
    if (referrer && !referrer.includes(window.location.hostname)) {
      localStorage.setItem("checkout_original_referrer", referrer);
    }
    // Persistir URL da página de entrada
    localStorage.setItem("checkout_page_url", window.location.href);
  } catch (e) {
    console.warn("[checkout] Falha ao capturar parâmetros de marketing:", e);
  }
}

/**
 * Extrai o ID numérico de um GraphQL gid da Shopify.
 * Ex: "gid://shopify/ProductVariant/42891234567890" -> "42891234567890"
 */
function numericVariantId(gid: string): string {
  const match = gid.match(/(\d+)(?!.*\d)/);
  return match ? match[1] : gid;
}

export function getStoredMarketingParams(): Partial<Record<string, string>> {
  if (typeof window === "undefined") return {};
  const out: Partial<Record<string, string>> = {};
  try {
    for (const key of MARKETING_KEYS) {
      const value = localStorage.getItem(storageKey(key));
      if (value) out[key] = value;
    }
    // Incluir referrer e page_url extras
    const referrer = localStorage.getItem("checkout_original_referrer");
    if (referrer) out["original_referrer"] = referrer;
    const pageUrl = localStorage.getItem("checkout_page_url");
    if (pageUrl) out["page_url"] = pageUrl;
  } catch {
    /* ignore */
  }
  return out;
}

/**
 * Monta o payload completo do carrinho no mesmo formato do snippet
 * legacy (incluindo título, imagem, preço e variant_title).
 */
function buildCartPayload(items: CartItem[]) {
  return items.map((item) => {
    const id = numericVariantId(item.variantId);
    const product = item.product.node;
    const img = product.images.edges[0]?.node;
    const variantTitle = getCheckoutVariantTitle(item.selectedOptions, item.variantTitle);
    return {
      id,
      variant_id: id,
      quantity: item.quantity,
      title: removeDefaultTitleSuffix(product.title),
      variant_title: variantTitle,
      price: parseFloat(item.price.amount),
      image: img?.url ?? "",
    };
  });
}

/**
 * Monta a URL final do checkout externo no mesmo formato que o tema antigo
 * da Shopify usava: cart base64 + storeId + UTMs + referrer + extras.
 */
export function buildExternalCheckoutUrl(
  items: CartItem[],
  discountCode?: string | null,
): string | null {
  if (typeof window === "undefined" || items.length === 0) return null;

  const cartPayload = buildCartPayload(items);

  let cartParam: string;
  try {
    cartParam = btoa(JSON.stringify(cartPayload));
  } catch (e) {
    console.error("[checkout] Falha ao serializar carrinho:", e);
    return null;
  }

  const url = new URL(EXTERNAL_CHECKOUT_URL);
  url.searchParams.set("cart", cartParam);
  url.searchParams.set("storeId", EXTERNAL_STORE_ID);

  // Incluir cupom se houver
  if (discountCode) {
    url.searchParams.set("shopify_discount", discountCode);
  }

  const marketing = getStoredMarketingParams();
  for (const [k, v] of Object.entries(marketing)) {
    if (v) url.searchParams.set(k, v);
  }

  // Identidade da jornada + atribuição completa para o checkout externo.
  const identity = getIdentity();
  if (identity.visitor_id) url.searchParams.set("visitor_id", identity.visitor_id);
  if (identity.site_session_id) url.searchParams.set("site_session_id", identity.site_session_id);
  if (identity.journey_id) url.searchParams.set("journey_id", identity.journey_id);
  for (const [k, v] of Object.entries(getEffectiveAttribution())) {
    if (v && !url.searchParams.has(k)) url.searchParams.set(k, String(v));
  }

  return url.toString();
}

/**
 * Utilitário de debug — exibe no console o estado completo do checkout
 * interceptor. Pode ser chamado manualmente via `window.checkoutDebug()`.
 */
export function checkoutDebug(): void {
  if (typeof window === "undefined") return;
  const marketing = getStoredMarketingParams();
  // eslint-disable-next-line no-console
  console.log("[CHECKOUT] === STATUS DO SISTEMA ===");
  // eslint-disable-next-line no-console
  console.log("Store ID:", EXTERNAL_STORE_ID);
  // eslint-disable-next-line no-console
  console.log("Checkout URL:", EXTERNAL_CHECKOUT_URL);
  // eslint-disable-next-line no-console
  console.log("Marketing capturado:", marketing);
}

// Expor globalmente para debug manual
if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>).checkoutDebug = checkoutDebug;
}
