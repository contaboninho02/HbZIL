import { useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Lock, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCartStore, MAX_CART_ITEMS } from "@/stores/cartStore";
import { clearDirectCheckoutItem, cartItemToCheckoutItem, stashCheckoutItems } from "@/lib/checkoutUrl";
import { formatBRL } from "@/lib/shopify";

export function CartDrawer() {
  const isOpen = useCartStore((s) => s.isOpen);
  const setOpen = useCartStore((s) => s.setOpen);
  const items = useCartStore((s) => s.items);
  const isLoading = useCartStore((s) => s.isLoading);
  const isSyncing = useCartStore((s) => s.isSyncing);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const syncCart = useCartStore((s) => s.syncCart);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    syncCart();
    void import("@/lib/journey-tracker").then((m) => m.trackJourney("cart_view"));
  }, [isOpen, syncCart]);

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
      /* never block checkout */
    }
    setOpen(false);
    void navigate({ to: "/checkout", search: { cart: undefined } });
  };

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent className="flex w-full flex-col bg-surface text-foreground border-border sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 font-display text-xl">
            <ShoppingBag className="h-5 w-5 text-primary" />
            Seu carrinho
            {totalItems > 0 && (
              <span className="rounded-full bg-checkout-green px-2 py-0.5 text-xs text-white">
                {totalItems}
              </span>
            )}
          </SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface">
              <ShoppingBag className="h-7 w-7 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">Seu carrinho está vazio.</p>
            <button
              onClick={() => setOpen(false)}
              className="mt-4 rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/10"
            >
              Continuar comprando
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto pr-1">
              <ul className="flex flex-col gap-3 py-2">
                {items.map((item) => {
                  const img = item.product.node.images.edges[0]?.node;
                  return (
                    <li
                      key={item.variantId}
                      className="flex gap-3 rounded-xl border border-border bg-background/40 p-3"
                    >
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-surface">
                        {img && (
                          <img
                            src={img.url}
                            alt={img.altText ?? item.product.node.title}
                            className="h-full w-full object-contain p-1"
                          />
                        )}
                      </div>
                      <div className="flex flex-1 flex-col">
                        <div className="line-clamp-2 text-sm font-semibold text-foreground">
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

                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center rounded-full border border-border">
                            <button
                              onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                              className="flex h-7 w-7 items-center justify-center text-muted-foreground hover:text-foreground"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-semibold">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                              disabled={totalItems >= MAX_CART_ITEMS}
                              className="flex h-7 w-7 items-center justify-center text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Plus className="h-3 w-3" />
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
            </div>

            <div className="border-t border-border pt-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-muted-foreground">Subtotal</span>
                <span className="font-display text-2xl font-black text-foreground">
                  {formatBRL(total, currency)}
                </span>
              </div>
              <div className="text-[11px] text-muted-foreground">
                Frete e impostos calculados no checkout.
              </div>
              <Link
                to="/cart"
                onClick={() => setOpen(false)}
                className="flex w-full items-center justify-center rounded-full border border-border bg-surface py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface/70"
              >
                Ver carrinho
              </Link>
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
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
