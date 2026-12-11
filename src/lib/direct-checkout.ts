// Compra direta: pula o carrinho e leva o visitante ao checkout embutido
// (/checkout), disparando antes os eventos que o Google Ads precisa.
import { cartItemToCheckoutItem, stashDirectCheckoutItem, stashCheckoutItems } from "@/lib/checkoutUrl";
import { track, trackAndWait } from "@/lib/site-tracker";
import type { CartItem } from "@/stores/cartStore";

function gtagEvent(name: string, params: Record<string, unknown>) {
  try {
    const w = window as unknown as { gtag?: (...args: unknown[]) => void };
    if (typeof window !== "undefined" && typeof w.gtag === "function") {
      w.gtag("event", name, { send_to: "AW-18482022115", ...params });
    }
  } catch {
    /* noop */
  }
}

export async function buyNowDirect(item: Omit<CartItem, "lineId">): Promise<void> {
  const currency = item.price.currencyCode || "BRL";
  const value = parseFloat(item.price.amount) * item.quantity;

  // Google Ads: add_to_cart com dados do item (begin_checkout dispara na /checkout).
  gtagEvent("add_to_cart", {
    currency,
    value,
    items: [
      {
        item_id: item.variantId,
        item_name: item.product.node.title,
        item_variant: item.variantTitle,
        price: parseFloat(item.price.amount),
        quantity: item.quantity,
      },
    ],
  });

  // Mapa em tempo real: marca a sessão como carrinho + checkout.
  track("cart", item.product.node.handle);
  const { trackJourney, trackJourneyAndWait } = await import("@/lib/journey-tracker");
  trackJourney("add_to_cart", {
    product: {
      id: item.product.node.id,
      handle: item.product.node.handle,
      variant_id: item.variantId,
      price_cents: Math.round(parseFloat(item.price.amount) * 100),
    },
    metadata: { direct: true },
  });
  await Promise.all([
    trackAndWait("checkout_intent"),
    trackJourneyAndWait("begin_checkout", {
      cart: { items_count: item.quantity, value_cents: Math.round(value * 100) },
      metadata: { direct: true },
    }),
  ]);

  // Guarda o item e abre o checkout embutido sem sair do domínio.
  const checkoutItem = cartItemToCheckoutItem({ ...item, lineId: null });
  try {
    stashCheckoutItems([checkoutItem], { subtotal: value, total: value });
  } catch {
    const { toast } = await import("sonner");
    toast.error("Permita o armazenamento nesta aba para abrir o checkout seguro.");
    return;
  }
  stashDirectCheckoutItem(checkoutItem);
  window.location.href = "/checkout";
}
