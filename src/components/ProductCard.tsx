import { Link } from "@tanstack/react-router";
import { ShoppingCart, Loader2, Star } from "lucide-react";
import { useCartStore } from "@/stores/cartStore";
import { formatBRL, type ShopifyProduct } from "@/lib/shopify";
import { calcularParcelas, MAX_PARCELAS } from "@/lib/installments";
import { getProductSocialProof } from "@/lib/product-social-proof";
import { useSkipCart } from "@/lib/store-settings";
import { buyNowDirect } from "@/lib/direct-checkout";
import { SeasonalBadge } from "@/components/SeasonalBadge";

interface Props {
  product: ShopifyProduct;
}

export function ProductCard({ product }: Props) {
  const addItem = useCartStore((s) => s.addItem);
  const isLoading = useCartStore((s) => s.isLoading);
  const skipCart = useSkipCart();

  const node = product.node;
  const image = node.images.edges[0]?.node;
  const variant = node.variants.edges[0]?.node;
  const price = variant?.price ?? node.priceRange.minVariantPrice;
  const compareAt = node.compareAtPriceRange?.minVariantPrice;

  const compareNum = compareAt ? parseFloat(compareAt.amount) : 0;
  const priceNum = parseFloat(price.amount);
  const discount =
    compareNum > priceNum ? Math.round(((compareNum - priceNum) / compareNum) * 100) : 0;

  const installment = calcularParcelas(priceNum)[MAX_PARCELAS - 1];
  const pixPrice = priceNum * 0.9;
  const outOfStock = variant ? !variant.availableForSale : false;
  const social = getProductSocialProof(node.handle);

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!variant || outOfStock) return;
    const payload = {
      product,
      variantId: variant.id,
      variantTitle: variant.title,
      price: variant.price,
      quantity: 1,
      selectedOptions: variant.selectedOptions ?? [],
    };
    if (skipCart) {
      await buyNowDirect(payload);
      return;
    }
    await addItem(payload);
  };

  return (
    <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      {/* Imagem */}
      <div className="relative aspect-square overflow-hidden bg-white">
        <div className="absolute left-3 top-3 z-10">
          {outOfStock ? (
            <span className="rounded-md bg-destructive px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-destructive-foreground">
              Esgotado
            </span>
          ) : (
            discount > 0 && (
              <span className="rounded-md bg-primary px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-primary-foreground shadow-sm">
                -{discount}% OFF
              </span>
            )
          )}
        </div>

        <Link to="/products/$handle" params={{ handle: node.handle }} className="block">
          {image ? (
            <img
              src={image.url}
              alt={image.altText ?? node.title}
              loading="lazy"
              className="h-full w-full object-contain p-5 transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              Sem imagem
            </div>
          )}
        </Link>
      </div>

      {/* Informações */}
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="empty:hidden"><SeasonalBadge available={!outOfStock} /></div>
        <Link to="/products/$handle" params={{ handle: node.handle }}>
          <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
            {node.title}
          </h3>
        </Link>

        {/* Estrelas */}
        <div className="flex items-center gap-1">
          <div className="flex items-center">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-3.5 w-3.5 ${
                  i < Math.round(social.rating)
                    ? "fill-yellow-400 text-yellow-400"
                    : "fill-muted text-muted"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="mt-auto space-y-0.5 pt-1">
          {discount > 0 && compareAt && (
            <div className="text-[11px] text-muted-foreground line-through">
              {formatBRL(compareAt.amount, compareAt.currencyCode)}
            </div>
          )}
          <div className="font-display text-lg font-extrabold text-foreground sm:text-xl">
            {formatBRL(price.amount, price.currencyCode)}
          </div>
          <div className="text-[11px] font-semibold text-checkout-green-hover">
            em até {installment.n}x de {formatBRL(installment.parcela, price.currencyCode)}
          </div>
          <div className="text-[11px] font-bold text-foreground">
            ou {formatBRL(pixPrice, price.currencyCode)} no Pix
          </div>
        </div>

        {outOfStock ? (
          <button
            disabled
            className="mt-2.5 w-full cursor-not-allowed rounded-xl border border-border bg-surface py-2.5 text-xs font-extrabold uppercase tracking-wide text-muted-foreground sm:text-sm"
          >
            Avise-me
          </button>
        ) : variant ? (
          <>
            {/* Mobile: leva à página do produto para escolher a variante */}
            <Link
              to="/products/$handle"
              params={{ handle: node.handle }}
              className="mt-2.5 flex w-full items-center justify-center rounded-xl bg-checkout-green py-2.5 text-xs font-extrabold uppercase tracking-wide text-white transition-colors hover:bg-checkout-green-hover sm:hidden"
            >
              Comprar
            </Link>
            {/* Desktop: adiciona direto ao carrinho */}
            <button
              onClick={handleAdd}
              disabled={isLoading}
              className="mt-2.5 hidden w-full items-center justify-center gap-2 rounded-xl bg-checkout-green py-2.5 text-xs font-extrabold uppercase tracking-wide text-white transition-colors hover:bg-checkout-green-hover disabled:opacity-50 sm:flex sm:text-sm"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" />
                  Comprar
                </>
              )}
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
