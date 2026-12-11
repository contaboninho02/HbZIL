import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Lock, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { useCartStore, MAX_CART_ITEMS } from "@/stores/cartStore";
import { clearDirectCheckoutItem, cartItemToCheckoutItem, stashCheckoutItems } from "@/lib/checkoutUrl";
import { formatBRL } from "@/lib/shopify";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Hoverboard Brasil - Mobilidade Elétrica" },
      { name: "description", content: "Revise os itens do seu carrinho antes de finalizar a compra." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const items = useCartStore((s) => s.items);
  const isLoading = useCartStore((s) => s.isLoading);
  const isSyncing = useCartStore((s) => s.isSyncing);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const syncCart = useCartStore((s) => s.syncCart);
  const navigate = useNavigate();

  useEffect(() => {
    syncCart();
    void import("@/lib/journey-tracker").then((m) => m.trackJourney("cart_view"));
  }, [syncCart]);

  const total = items.reduce((sum, i) => sum + parseFloat(i.price.amount) * i.quantity, 0);
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const currency = items[0]?.price.currencyCode ?? "BRL";

  const handleCheckout = async () => {
    if (items.length === 0) return;
    // Carrinho da loja tem prioridade: descarta item de compra direta antigo.
    try {
      stashCheckoutItems(items.map(cartItemToCheckoutItem), { subtotal: total, total });
    } catch {
      const { toast } = await import("sonner");
      toast.error("Permita o armazenamento nesta aba para abrir o checkout seguro.");
      return;
    }
    clearDirectCheckoutItem();
    try {
      const { trackAndWait } = await import("@/lib/site-tracker");
      const { trackJourneyAndWait } = await import("@/lib/journey-tracker");
      await Promise.all([
        trackAndWait("checkout_intent"),
        trackJourneyAndWait("begin_checkout", {
          cart: { items_count: totalItems, value_cents: Math.round(total * 100) },
        }),
      ]);
    } catch {
      /* nunca bloquear o checkout */
    }
    void navigate({ to: "/checkout", search: { cart: undefined } });
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="mb-6 font-display text-3xl font-black text-foreground sm:text-4xl">
        Seu carrinho
      </h1>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface/40 px-6 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface">
            <ShoppingBag className="h-7 w-7 text-muted-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">Seu carrinho está vazio.</p>
          <Link
            to="/"
            className="mt-4 rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/10"
          >
            Continuar comprando
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <ul className="flex flex-col gap-3">
            {items.map((item) => {
              const img = item.product.node.images.edges[0]?.node;
              return (
                <li
                  key={item.variantId}
                  className="flex gap-4 rounded-xl border border-border bg-background/40 p-4"
                >
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-surface sm:h-28 sm:w-28">
                    {img && (
                      <img
                        src={img.url}
                        alt={img.altText ?? item.product.node.title}
                        className="h-full w-full object-contain p-1"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col">
                    <div className="text-sm font-semibold text-foreground sm:text-base">
                      {item.product.node.title}
                    </div>
                    {item.selectedOptions.length > 0 && item.variantTitle !== "Default Title" && (
                      <div className="text-xs text-muted-foreground">
                        {item.selectedOptions.map((o) => o.value).join(" • ")}
                      </div>
                    )}
                    <div className="mt-1 text-sm font-bold text-primary">
                      {formatBRL(item.price.amount, item.price.currencyCode)}
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-full border border-border">
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground"
                          aria-label="Diminuir"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          disabled={totalItems >= MAX_CART_ITEMS}
                          className="flex h-8 w-8 items-center justify-center text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Aumentar"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.variantId)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remover"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <aside className="h-fit rounded-2xl border border-border bg-surface/40 p-5 lg:sticky lg:top-24">
            <h2 className="mb-4 font-display text-lg font-bold">Resumo</h2>
            <div className="flex items-baseline justify-between border-b border-border pb-4">
              <span className="text-sm text-muted-foreground">Subtotal</span>
              <span className="font-display text-2xl font-black text-foreground">
                {formatBRL(total, currency)}
              </span>
            </div>
            <p className="py-3 text-[11px] text-muted-foreground">
              Frete e impostos calculados no checkout.
            </p>
            <button
              onClick={handleCheckout}
              disabled={isLoading || isSyncing}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-checkout-green py-3 text-sm font-bold text-white transition-colors hover:bg-checkout-green-hover disabled:opacity-60"
            >
              {isLoading || isSyncing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Finalizar compra <Lock className="h-4 w-4" />
                </>
              )}
            </button>
            <Link
              to="/"
              className="mt-3 flex w-full items-center justify-center rounded-full border border-border py-2.5 text-sm font-semibold text-foreground hover:bg-surface"
            >
              Continuar comprando
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}
