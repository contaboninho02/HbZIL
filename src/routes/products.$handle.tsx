import { createFileRoute, Link, notFound, redirect, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useEffect, useState } from "react";

const numericFromGid = (gid: string) => gid.split("/").pop() ?? gid;

/** Pede ao CDN da Shopify uma versão redimensionada da imagem (mobile mais leve). */
function cdnImage(url: string, width: number): string {
  try {
    const u = new URL(url);
    u.searchParams.set("width", String(width));
    return u.toString();
  } catch {
    return url;
  }
}


const productSearchSchema = z.object({
  variant: fallback(z.string(), "").default(""),
});
import { fetchProductByHandle, formatBRL, type ShopifyProduct } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";
import { BKReviewsWidget, shopifyNumericId } from "@/components/BKReviewsWidget";
import { InstallmentsDialog } from "@/components/InstallmentsDialog";
import { SeasonalBadge } from "@/components/SeasonalBadge";

import { ProductDescription } from "@/components/ProductDescription";
import { SafeBoundary } from "@/components/SafeBoundary";
import { RouteErrorFallback } from "@/components/RouteErrorFallback";
import { track } from "@/lib/site-tracker";
import { getProductSocialProof } from "@/lib/product-social-proof";
import { buyNowDirect } from "@/lib/direct-checkout";
import { ChevronLeft, Users, Flame, Loader2, ShieldCheck, ShoppingCart, Truck, Bluetooth, Lightbulb, Lock, CreditCard } from "lucide-react";


const productQuery = (handle: string) =>
  queryOptions({
    queryKey: ["product", handle],
    queryFn: async (): Promise<ShopifyProduct> => {
      const p = await fetchProductByHandle(handle);
      if (!p) throw notFound();
      return p;
    },
    staleTime: 1000 * 60 * 5,
  });

export const Route = createFileRoute("/products/$handle")({
  validateSearch: zodValidator(productSearchSchema),
  loader: ({ context, params }) => {
    const LEGACY_X13_HANDLES: Record<string, string> = {
      "scooter-eletrica-x13-1000w": "bicicleta-eletrica-x13-1000w-com-bluetooth-e-bateria-de-litio",
      "bicicleta-eletrica-x13-1000w": "bicicleta-eletrica-x13-1000w-com-bluetooth-e-bateria-de-litio",
    };
    const target = LEGACY_X13_HANDLES[params.handle];
    if (target) {
      throw redirect({
        to: "/products/$handle",
        params: { handle: target },
        replace: true,
      });
    }
    return context.queryClient.ensureQueryData(productQuery(params.handle));
  },
  head: ({ loaderData }) => {
    const node = loaderData?.node;
    const title = `${node?.title ?? "Produto"} | Hoverboard Brasil`;
    const description = `Confira ${node?.title ?? "os produtos de mobilidade elétrica"} na Hoverboard Brasil. Veja modelos, opções de pagamento e detalhes do produto.`;
    const image = node?.images.edges[0]?.node.url;
    return { meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(image?.startsWith("https://") ? [
        { property: "og:image", content: image },
        { name: "twitter:image", content: image },
      ] : []),
    ] };
  },
  component: ProductPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-black text-foreground">Produto não encontrado</h1>
      <p className="mt-2 text-muted-foreground">Esse produto pode ter sido removido ou está fora de estoque.</p>
      <Link to="/" className="mt-6 inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">
        Voltar à loja
      </Link>
    </div>
  ),
  errorComponent: RouteErrorFallback,
});


function ProductPage() {
  const { handle } = Route.useParams();
  useEffect(() => {
    track("product", handle);
  }, [handle]);
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/products/$handle" });
  const { data: product } = useSuspenseQuery(productQuery(handle));
  const node = product.node;

  const findVariantIdByParam = (param: string): string | null => {
    if (!param) return null;
    const match = node.variants.edges.find(
      (v: { node: { id: string; availableForSale: boolean } }) =>
        numericFromGid(v.node.id) === param || v.node.id === param,
    );
    return match?.node.id ?? null;
  };

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    () => findVariantIdByParam(search.variant) ?? node.variants.edges[0]?.node.id ?? "",
  );
  const [activeImage, setActiveImage] = useState(0);

  const addItem = useCartStore((s) => s.addItem);
  // Loading local por botão: só o botão pressionado mostra o spinner.
  const [pending, setPending] = useState<"add" | "buy" | null>(null);
  const social = getProductSocialProof(node.handle);

  const selectedVariant = node.variants.edges.find((v: { node: { id: string } }) => v.node.id === selectedVariantId)?.node
    ?? node.variants.edges[0]?.node;

  const images = node.images.edges;

  // product_view com preço/variante reais (uma vez por produto+variante).
  useEffect(() => {
    if (!selectedVariant) return;
    void import("@/lib/journey-tracker").then((m) =>
      m.trackJourney("product_view", {
        product: {
          id: node.id,
          handle: node.handle,
          variant_id: numericFromGid(selectedVariant.id),
          price_cents: Math.round(parseFloat(selectedVariant.price.amount) * 100),
        },
        metadata: { title: node.title, available: selectedVariant.availableForSale },
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id, selectedVariant?.id]);

  useEffect(() => {
    const variantImgUrl = selectedVariant?.image?.url;
    if (!variantImgUrl) return;
    const idx = images.findIndex((img: { node: { url: string } }) => img.node.url === variantImgUrl);
    if (idx >= 0) setActiveImage(idx);
  }, [selectedVariantId, selectedVariant?.image?.url, images]);

  // Sync selection with ?variant= (e.g., links from Google Shopping / back-navigation).
  useEffect(() => {
    const id = findVariantIdByParam(search.variant);
    if (id && id !== selectedVariantId) setSelectedVariantId(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.variant]);

  const selectVariant = (id: string) => {
    void import("@/lib/journey-tracker").then((m) =>
      m.trackJourney("variant_change", {
        product: { id: node.id, handle, variant_id: numericFromGid(id) },
      }),
    );
    setSelectedVariantId(id);
    navigate({
      to: "/products/$handle",
      params: { handle },
      search: { variant: numericFromGid(id) },
      replace: true,
    });
  };


  if (!selectedVariant) {
    return <div className="px-4 py-24 text-center text-muted-foreground">Produto sem variantes disponíveis.</div>;
  }

  const price = selectedVariant.price;
  const priceNum = parseFloat(price.amount);
  const compareAt = node.compareAtPriceRange?.minVariantPrice;
  const compareNum = compareAt ? parseFloat(compareAt.amount) : 0;
  const discount = compareNum > priceNum ? Math.round(((compareNum - priceNum) / compareNum) * 100) : 0;
  const pixPrice = priceNum * 0.9;

  const variantImg = selectedVariant.image;
  const fallbackImg = images[activeImage]?.node ?? images[0]?.node;
  const currentImg =
    variantImg && !images.some((img: { node: { url: string } }) => img.node.url === variantImg.url)
      ? variantImg
      : fallbackImg;

  const buyPayload = {
    product,
    variantId: selectedVariant.id,
    variantTitle: selectedVariant.title,
    price: selectedVariant.price,
    quantity: 1,
    selectedOptions: selectedVariant.selectedOptions ?? [],
  };

  const handleAddToCart = async () => {
    if (pending) return;
    setPending("add");
    try {
      await addItem(buyPayload);
    } finally {
      setPending(null);
    }
  };

  const handleBuyNow = async () => {
    if (pending) return;
    setPending("buy");
    try {
      await buyNowDirect(buyPayload);
    } finally {
      setPending(null);
    }
  };




  // Detect collection from product title
  const t = node.title;
  const isBicicletaX13 = /x13/i.test(t);
  const collection: { slug: string; label: string } | null =
    /scooter|bicicleta|x13|super\s*power|gts/i.test(t)
      ? { slug: "autopropelidos", label: "Autopropelidos" }
      : /triciclo|drift/i.test(t)
      ? { slug: "triciclo-drift", label: "Triciclos Drift" }
      : /8[.,]?5/i.test(t)
      ? { slug: "8-5-polegadas", label: "Hoverboards 8,5\" Offroad" }
      : /10\s*polegadas/i.test(t)
      ? { slug: "10-polegadas", label: "Hoverboards 10\"" }
      : /6[.,]?5/i.test(t)
      ? { slug: "6-5-polegadas", label: "Hoverboards 6,5\"" }
      : /carregador|capa|acess/i.test(t)
      ? { slug: "acessorios", label: "Acessórios" }
      : null;

  return (
    <div className="container-site pb-32 pt-6 lg:pb-12">
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-sm">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary"
        >
          <ChevronLeft className="h-4 w-4" />
          Voltar à loja
        </Link>
        {collection && (
          <>
            <span className="text-muted-foreground/50">/</span>
            <Link
              to="/collections/$slug"
              params={{ slug: collection.slug }}
              className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary hover:bg-primary/15"
            >
              {collection.label}
            </Link>
          </>
        )}
      </nav>


      {/* Andar 1: Galeria + Buy box */}
      <div className="grid w-full gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:items-start lg:gap-10 2xl:grid-cols-[minmax(0,1fr)_minmax(0,600px)] 2xl:gap-14">
        {/* Gallery — sticky no desktop */}
        <div className="w-full space-y-3 lg:sticky lg:top-24 lg:mx-auto lg:max-w-[560px] 2xl:max-w-[640px]">
          <div className="relative aspect-square overflow-hidden rounded-2xl lg:max-h-[560px] 2xl:max-h-[680px]">
            {currentImg && (
              <img
                src={cdnImage(currentImg.url, 900)}
                srcSet={`${cdnImage(currentImg.url, 500)} 500w, ${cdnImage(currentImg.url, 900)} 900w, ${cdnImage(currentImg.url, 1300)} 1300w`}
                sizes="(min-width: 1024px) 45vw, 100vw"

                alt={currentImg.altText ?? node.title}
                width={800}
                height={800}
                fetchPriority="high"
                className="h-full w-full object-contain select-none"
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
              />
            )}
            {discount > 0 && (
              <span className="absolute left-2 top-2 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
                {discount}% OFF
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {images.map((img: { node: { url: string; altText: string | null } }, i: number) => (
                <button
                  key={img.node.url}
                  onClick={() => setActiveImage(i)}
                  className={`aspect-square overflow-hidden rounded-lg border transition ${
                    i === activeImage ? "border-primary glow-brand" : "border-border/40"
                  }`}
                >
                  <img
                    src={cdnImage(img.node.url, 160)}
                    alt=""
                    width={160}
                    height={160}
                    loading="lazy"
                    className="h-full w-full object-contain p-1 select-none"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                  />
                </button>
              ))}
            </div>
          )}

        </div>

        {/* Buy box — clean, sem painel */}
        <div className="w-full lg:max-w-none">
          <div className="space-y-5">
            <div>
              <div className="mb-2 empty:hidden"><SeasonalBadge available={selectedVariant.availableForSale} /></div>
              <div className="text-xs font-semibold uppercase tracking-wider text-primary">
                {node.vendor || "Hoverboard Brasil"}
              </div>
              <h1 className="mt-2 font-display text-2xl font-black tracking-tight text-foreground sm:text-3xl lg:text-[2rem] lg:leading-tight">
                {node.title}
              </h1>
              {social.watchingNow !== null && selectedVariant.availableForSale && (
                <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  {social.watchingNow} pessoas estão de olho neste produto
                </div>
              )}
            </div>

            {/* Price block */}
            <div>
              {discount > 0 && compareAt && (
                <div className="text-sm text-muted-foreground line-through">
                  {formatBRL(compareAt.amount, compareAt.currencyCode)}
                </div>
              )}
              <div className="font-display text-4xl font-black text-primary">
                {formatBRL(price.amount, price.currencyCode)}
              </div>
              <div className="mt-1 text-sm text-brand-green">
                ou <strong>{formatBRL(pixPrice, price.currencyCode)}</strong> via Pix{" "}
                <span className="ml-1 rounded-full bg-brand-green px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-background">
                  10% OFF
                </span>
              </div>
              <InstallmentsDialog price={priceNum} currencyCode={price.currencyCode} />

              {social.stockLeft !== null && selectedVariant.availableForSale && (
                <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-red-600">
                  <Flame className="h-3 w-3" />
                  Restam apenas {social.stockLeft} unidades
                </div>
              )}
            </div>


            {/* Variants — sempre antes dos botões, para o cliente confirmar a cor/modelo */}

            {node.variants.edges.length > 1 && (
              <div>
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Escolha a opção:{" "}
                  <span className="text-primary">{selectedVariant.title}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {node.variants.edges.map((v: { node: { id: string; title: string; availableForSale: boolean } }) => {
                    const isSelected = v.node.id === selectedVariantId;
                    const isAvailable = v.node.availableForSale;
                    return (
                      <button
                        key={v.node.id}
                        disabled={!isAvailable}
                        onClick={() => selectVariant(v.node.id)}
                        className={`relative rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
                          isSelected
                            ? "border-primary bg-primary/15 text-primary glow-brand ring-2 ring-primary/40"
                            : "border-border bg-surface text-foreground hover:border-primary/40"
                        } ${!isAvailable ? "cursor-not-allowed opacity-40 line-through" : ""}`}
                      >
                        {v.node.title}
                        {!isAvailable && (
                          <span className="ml-1 text-[10px] font-bold uppercase text-red-600">
                            esgotado
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CTA mobile — depois da escolha da variante */}
            <div className="flex flex-col gap-2 lg:hidden">
              <button
                onClick={handleAddToCart}
                disabled={pending !== null || !selectedVariant.availableForSale}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
              >
                {pending === "add" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : !selectedVariant.availableForSale ? (
                  "Esgotado"
                ) : (
                  <>
                    <ShoppingCart className="h-5 w-5" />
                    Adicionar ao carrinho
                  </>
                )}
              </button>
              <button
                onClick={handleBuyNow}
                disabled={pending !== null || !selectedVariant.availableForSale}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-checkout-green py-3.5 text-sm font-bold text-white transition hover:bg-checkout-green-hover disabled:opacity-60"
              >
                {pending === "buy" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : !selectedVariant.availableForSale ? (
                  "Esgotado"
                ) : (
                  "Comprar agora"
                )}
              </button>
            </div>


            {/* CTA desktop */}
            <div className="hidden flex-col gap-2 lg:flex">
              <button
                onClick={handleAddToCart}
                disabled={pending !== null || !selectedVariant.availableForSale}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-4 text-base font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
              >
                {pending === "add" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : !selectedVariant.availableForSale ? (
                  "Esgotado"
                ) : (
                  <>
                    <ShoppingCart className="h-5 w-5" />
                    Adicionar ao carrinho
                  </>
                )}
              </button>
              <button
                onClick={handleBuyNow}
                disabled={pending !== null || !selectedVariant.availableForSale}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-checkout-green py-4 text-base font-bold text-white transition hover:bg-checkout-green-hover disabled:opacity-60"
              >
                {pending === "buy" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : !selectedVariant.availableForSale ? (
                  "Esgotado"
                ) : (
                  "Comprar agora"
                )}
              </button>
            </div>


            {/* Aviso de frete calculado no checkout */}
            <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-surface px-4 py-3 text-xs text-muted-foreground">
              <Truck className="h-4 w-4 shrink-0 text-primary" />
              <span>
                Frete e prazo calculados ao avançar para o checkout, após
                informar o CEP de entrega.
              </span>
            </div>

            {/* Features */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
              <Feature icon={<ShieldCheck className="h-4 w-4" />} label={isBicicletaX13 ? "Garantia 6 meses" : "Garantia 1 ano"} />
              <Feature icon={<Truck className="h-4 w-4" />} label="Envio Brasil" />
              <Feature icon={<Bluetooth className="h-4 w-4" />} label="Bluetooth" />
              <Feature icon={<Lightbulb className="h-4 w-4" />} label="LEDs" />
            </div>
          </div>
        </div>
      </div>

      {/* Andar 2: Descrição */}
      <section className="mt-16">
        <SafeBoundary label="ProductDescription">
          <ProductDescription title={node.title} descriptionHtml={node.descriptionHtml ?? ""} />
        </SafeBoundary>
      </section>


      {/* Andar 3: Avaliações */}
      <section id="reviews" className="mt-6 scroll-mt-24">
        <div className="mx-auto w-full max-w-[1400px]">
          <SafeBoundary label="BKReviewsWidget">
            <BKReviewsWidget productId={shopifyNumericId(node.id)} />
          </SafeBoundary>
        </div>
      </section>



      {/* CTA sticky no mobile — com preço visível */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="min-w-0 leading-tight">
          <div className="truncate font-display text-lg font-black text-primary">
            {formatBRL(price.amount, price.currencyCode)}
          </div>
          <div className="truncate text-[11px] font-semibold text-brand-green">
            {formatBRL(pixPrice, price.currencyCode)} no Pix
          </div>
        </div>
        <button
          onClick={handleBuyNow}
          disabled={pending !== null || !selectedVariant.availableForSale}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-checkout-green py-3.5 text-sm font-bold text-white transition hover:bg-checkout-green-hover disabled:opacity-60"
        >
          {pending === "buy" ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : !selectedVariant.availableForSale ? (
            "Esgotado"
          ) : (
            "Comprar agora"
          )}
        </button>
      </div>
    </div>
  );
}

/** Reforço de confiança imediatamente abaixo dos botões de compra. */
function BuyReassurance() {
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-muted-foreground">
      <span className="inline-flex items-center gap-1">
        <Lock className="h-3.5 w-3.5 text-brand-green" />
        Compra 100% segura
      </span>
      <span className="inline-flex items-center gap-1">
        <Truck className="h-3.5 w-3.5 text-primary" />
        Envio em até 48h
      </span>
      <span className="inline-flex items-center gap-1">
        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
        Garantia de 12 meses
      </span>
      <span className="inline-flex items-center gap-1">
        <CreditCard className="h-3.5 w-3.5 text-primary" />
        Pix ou cartão em até 12x
      </span>
    </div>
  );
}


function Feature({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-primary">{icon}</span>
      <span className="text-xs font-semibold text-foreground">{label}</span>
    </div>
  );
}

