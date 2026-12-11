import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  CHECKOUT_ORIGIN,
  buildCheckoutEmbedUrl,
  cartItemToCheckoutItem,
  readDirectCheckoutItem,
  clearDirectCheckoutItem,
  readCheckoutParameters,
  clearCheckoutPayload,
  type CheckoutCartItem,
} from "@/lib/checkoutUrl";
import { CHECKOUT_PAYLOAD_KEY, readCheckoutMessage } from "@/lib/checkout-payload";
import { useCartStore } from "@/stores/cartStore";

export const Route = createFileRoute("/checkout")({
  // Preserve every legacy parameter until the client saves it and cleans the URL.
  validateSearch: (search: Record<string, unknown>) => search,
  head: () => ({
    meta: [
      { title: "Finalizar compra — Hoverboard Brasil" },
      { name: "description", content: "Conclua seu pedido com segurança, sem sair da Hoverboard Brasil." },
      { property: "og:title", content: "Finalizar compra — Hoverboard Brasil" },
      { property: "og:description", content: "Conclua seu pedido com segurança, sem sair da Hoverboard Brasil." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CheckoutPage,
});

function gtagBeginCheckout(items: CheckoutCartItem[]) {
  try {
    const w = window as unknown as { gtag?: (...args: unknown[]) => void };
    if (typeof w.gtag !== "function") return;
    w.gtag("event", "begin_checkout", {
      send_to: "AW-18482022115",
      currency: "BRL",
      value: items.reduce((s, i) => s + i.price * Math.max(1, i.quantity), 0),
      items: items.map((i) => ({
        item_id: String(i.variant_id ?? i.id), item_name: i.title,
        item_variant: i.variant_title ?? "", price: i.price, quantity: Math.max(1, i.quantity),
      })),
    });
  } catch { /* noop */ }
}

function CheckoutPage() {
  const navigate = useNavigate();
  const [iframeUrl, setIframeUrl] = useState<string | null>(null);
  const [empty, setEmpty] = useState(false);
  const [ready, setReady] = useState(false);
  const [height, setHeight] = useState<number | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const loadedRef = useRef(false);
  const initializedRef = useRef(false);
  const paidOrdersRef = useRef(new Set<string>());

  useEffect(() => {
    if (!iframeUrl) return;
    const timer = setTimeout(() => {
      if (loadedRef.current) return;
      void import("@/lib/journey-tracker").then((m) =>
        m.trackJourney("engagement", { metadata: { checkout_load_timeout: true, after_ms: 8000 } }),
      );
    }, 8000);
    return () => clearTimeout(timer);
  }, [iframeUrl]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const message = readCheckoutMessage(event.origin, event.source, frameRef.current?.contentWindow, event.data);
      if (!message) return;
      if (message.type === "checkout:ready") {
        if (!loadedRef.current) {
          loadedRef.current = true;
          void import("@/lib/site-tracker").then((m) => m.track("checkout"));
          void import("@/lib/journey-tracker").then((m) =>
            m.trackJourney("checkout_redirect", { metadata: { embed: true } }),
          );
        }
        setReady(true);
      } else if (message.type === "checkout:height") {
        setHeight(message.height);
      } else if (message.type === "checkout:order-created") {
        void import("@/lib/journey-tracker").then((m) => m.trackJourney("engagement", {
          metadata: { checkout_order_created: true, order_id: message.orderId, payment_method: message.paymentMethod, total: message.total },
        }));
      } else if (message.type === "checkout:paid-inline") {
        const key = message.orderId ?? "inline";
        if (paidOrdersRef.current.has(key)) return;
        paidOrdersRef.current.add(key);
        useCartStore.getState().clearCart();
        clearDirectCheckoutItem();
        clearCheckoutPayload();
        window.scrollTo({ top: 0 });
      }
      // Failed payments and confirmations stay inside the checkout. Never redirect.
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    let params = readCheckoutParameters();
    if (!params.has("cart") && !params.has("product_id") && !params.has("variant_id")) {
      const direct = readDirectCheckoutItem();
      const items = direct ? [direct] : useCartStore.getState().items.map(cartItemToCheckoutItem);
      if (items.length === 0) {
        setEmpty(true);
        if (window.location.search || window.location.hash) {
          window.history.replaceState(window.history.state, "", "/checkout");
        }
        return;
      }
      const subtotal = items.reduce((s, i) => s + i.price * Math.max(1, i.quantity), 0);
      const fallback = new URL(buildCheckoutEmbedUrl(items, { subtotal, total: subtotal })).searchParams;
      params.forEach((value, key) => fallback.set(key, value));
      params = fallback;
    }
    // Record begin_checkout with the actual cart, including on reload/legacy links.
    const cart = params.get("cart");
    if (cart) {
      try {
        const decoded: unknown = JSON.parse(decodeURIComponent(escape(atob(cart))));
        if (Array.isArray(decoded) && decoded.every((item) => item && typeof item.title === "string" && Number.isFinite(item.price) && Number.isFinite(item.quantity))) {
          gtagBeginCheckout(decoded as CheckoutCartItem[]);
        }
      } catch { /* The external checkout validates legacy cart data. */ }
    }
    try { sessionStorage.setItem(CHECKOUT_PAYLOAD_KEY, JSON.stringify(Object.fromEntries(params))); } catch { /* URL compatibility still works */ }
    setIframeUrl(`${CHECKOUT_ORIGIN}/checkout?${params.toString()}`);
    if (window.location.search || window.location.hash) {
      // Preserve TanStack's history metadata instead of replacing it with an empty object.
      window.history.replaceState(window.history.state, "", "/checkout");
    }
  }, []);

  return (
    <div className="relative m-0 min-h-dvh w-full overflow-x-hidden bg-background p-0">
      {iframeUrl && (
        <iframe
          ref={frameRef}
          src={iframeUrl}
          title="Checkout de pagamento"
          className="m-0 block w-full border-0 p-0"
          style={{ minHeight: "100dvh", height: height ? `${height}px` : "100dvh", backgroundColor: "#F5F5F7" }}
          allow="payment; clipboard-write"
        />
      )}
      {!ready && (
        <div role="status" aria-live="polite" className="absolute inset-0 flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-4 text-center">
          {!empty && <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />}
          <p className="text-sm text-muted-foreground">
            {empty ? "Seu carrinho está vazio." : "Carregando checkout seguro…"}
          </p>
          {empty && <button type="button" onClick={() => void navigate({ to: "/" })} className="text-sm font-semibold text-primary">Voltar à loja</button>}
        </div>
      )}
    </div>
  );
}
