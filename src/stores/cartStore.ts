import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { toast } from "sonner";

export const MAX_CART_ITEMS = 3;
import {
  addLineToShopifyCart,
  createShopifyCart,
  fetchCart,
  removeLineFromShopifyCart,
  updateShopifyCartLine,
  type ShopifyProduct,
} from "@/lib/shopify";
import { buildExternalCheckoutUrl } from "@/lib/external-checkout";
import { track } from "@/lib/site-tracker";

export interface CartItem {
  lineId: string | null;
  product: ShopifyProduct;
  variantId: string;
  variantTitle: string;
  price: { amount: string; currencyCode: string };
  quantity: number;
  selectedOptions: Array<{ name: string; value: string }>;
}

interface CartStore {
  items: CartItem[];
  cartId: string | null;
  checkoutUrl: string | null;
  isLoading: boolean;
  isSyncing: boolean;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  addItem: (item: Omit<CartItem, "lineId">) => Promise<void>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  clearCart: () => void;
  syncCart: () => Promise<void>;
  getCheckoutUrl: () => string | null;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      cartId: null,
      checkoutUrl: null,
      isLoading: false,
      isSyncing: false,
      isOpen: false,

      setOpen: (open) => set({ isOpen: open }),

      addItem: async (item) => {
        const { items, cartId, clearCart } = get();
        const existingItem = items.find((i) => i.variantId === item.variantId);

        const currentTotal = items.reduce((s, i) => s + i.quantity, 0);
        if (currentTotal + item.quantity > MAX_CART_ITEMS) {
          toast.error(`Limite de ${MAX_CART_ITEMS} produtos por pedido`, {
            description: "Finalize esta compra para adicionar mais itens.",
          });
          set({ isOpen: true });
          return;
        }

        set({ isLoading: true });
        track("cart", item.product.node.handle);
        void import("@/lib/journey-tracker").then((m) =>
          m.trackJourney("add_to_cart", {
            product: {
              id: item.product.node.id,
              handle: item.product.node.handle,
              variant_id: item.variantId,
              price_cents: Math.round(parseFloat(item.price.amount) * 100),
            },
            cart: {
              items_count: currentTotal + item.quantity,
              value_cents: Math.round(
                (items.reduce((s, i) => s + parseFloat(i.price.amount) * i.quantity, 0) +
                  parseFloat(item.price.amount) * item.quantity) *
                  100,
              ),
            },
            metadata: { variant_title: item.variantTitle },
          }),
        );
        // Google Ads add_to_cart event
        try {
          const w = window as unknown as { gtag?: (...args: unknown[]) => void };
          if (typeof window !== "undefined" && typeof w.gtag === "function") {
            w.gtag("event", "add_to_cart", {
              send_to: "AW-18482022115",
              currency: item.price.currencyCode || "BRL",
              value: parseFloat(item.price.amount) * item.quantity,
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
          }
        } catch {
          /* noop */
        }
        try {
          if (!cartId) {
            const result = await createShopifyCart({
              variantId: item.variantId,
              quantity: item.quantity,
            });
            if (result) {
              set({
                cartId: result.cartId,
                checkoutUrl: result.checkoutUrl,
                items: [{ ...item, lineId: result.lineId }],
                isOpen: true,
              });
            }
          } else if (existingItem) {
            const newQuantity = existingItem.quantity + item.quantity;
            if (!existingItem.lineId) return;
            const result = await updateShopifyCartLine(cartId, existingItem.lineId, newQuantity);
            if (result.success) {
              const currentItems = get().items;
              set({
                items: currentItems.map((i) =>
                  i.variantId === item.variantId ? { ...i, quantity: newQuantity } : i,
                ),
                isOpen: true,
              });
            } else if ("cartNotFound" in result && result.cartNotFound) {
              clearCart();
            }
          } else {
            const result = await addLineToShopifyCart(cartId, {
              variantId: item.variantId,
              quantity: item.quantity,
            });
            if (result.success) {
              const currentItems = get().items;
              set({
                items: [...currentItems, { ...item, lineId: result.lineId ?? null }],
                isOpen: true,
              });
            } else if ("cartNotFound" in result && result.cartNotFound) {
              clearCart();
            }
          }
        } catch (error) {
          console.error("Failed to add item:", error);
        } finally {
          set({ isLoading: false });
        }
      },

      updateQuantity: async (variantId, quantity) => {
        if (quantity <= 0) {
          await get().removeItem(variantId);
          return;
        }
        const { items, cartId, clearCart } = get();
        const item = items.find((i) => i.variantId === variantId);
        if (!item?.lineId || !cartId) return;

        const otherTotal = items.reduce(
          (s, i) => s + (i.variantId === variantId ? 0 : i.quantity),
          0,
        );
        if (otherTotal + quantity > MAX_CART_ITEMS) {
          toast.error(`Limite de ${MAX_CART_ITEMS} produtos por pedido`);
          return;
        }

        set({ isLoading: true });
        try {
          const result = await updateShopifyCartLine(cartId, item.lineId, quantity);
          if (result.success) {
            const currentItems = get().items;
            set({
              items: currentItems.map((i) => (i.variantId === variantId ? { ...i, quantity } : i)),
            });
          } else if ("cartNotFound" in result && result.cartNotFound) {
            clearCart();
          }
        } finally {
          set({ isLoading: false });
        }
      },

      removeItem: async (variantId) => {
        const { items, cartId, clearCart } = get();
        const item = items.find((i) => i.variantId === variantId);
        if (!item?.lineId || !cartId) return;

        set({ isLoading: true });
        void import("@/lib/journey-tracker").then((m) =>
          m.trackJourney("remove_from_cart", {
            product: {
              id: item.product.node.id,
              handle: item.product.node.handle,
              variant_id: item.variantId,
              price_cents: Math.round(parseFloat(item.price.amount) * 100),
            },
            cart: { items_count: item.quantity },
          }),
        );
        try {
          const result = await removeLineFromShopifyCart(cartId, item.lineId);
          if (result.success) {
            const currentItems = get().items;
            const newItems = currentItems.filter((i) => i.variantId !== variantId);
            if (newItems.length === 0) clearCart();
            else set({ items: newItems });
          } else if ("cartNotFound" in result && result.cartNotFound) {
            clearCart();
          }
        } finally {
          set({ isLoading: false });
        }
      },

      clearCart: () => set({ items: [], cartId: null, checkoutUrl: null }),
      getCheckoutUrl: () => buildExternalCheckoutUrl(get().items),

      syncCart: async () => {
        const { cartId, isSyncing, clearCart } = get();
        if (!cartId || isSyncing) return;
        set({ isSyncing: true });
        try {
          const data = await fetchCart(cartId);
          if (!data) return;
          const cart = data?.data?.cart;
          if (!cart || cart.totalQuantity === 0) clearCart();
        } catch (error) {
          console.error("Failed to sync cart:", error);
        } finally {
          set({ isSyncing: false });
        }
      },
    }),
    {
      name: "hoverboard-brasil-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        cartId: state.cartId,
        checkoutUrl: state.checkoutUrl,
      }),
    },
  ),
);
