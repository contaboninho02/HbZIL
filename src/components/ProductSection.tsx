import { useEffect, useState, type ReactNode } from "react";
import { ProductCard } from "@/components/ProductCard";
import type { ShopifyProduct } from "@/lib/shopify";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  type CarouselApi,
} from "@/components/ui/carousel";

interface Props {
  id?: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  products: ShopifyProduct[];
  loading?: boolean;
  headerAction?: ReactNode;
  accent?: boolean;
}

export function ProductSection({ id, eyebrow, title, subtitle, products, loading, headerAction, accent }: Props) {
  const [api, setApi] = useState<CarouselApi>();
  const [index, setIndex] = useState(0);
  const [snaps, setSnaps] = useState(0);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setIndex(api.selectedScrollSnap());
    const onReInit = () => setSnaps(api.scrollSnapList().length);
    api.on("select", onSelect);
    api.on("reInit", onReInit);
    setSnaps(api.scrollSnapList().length);
    setIndex(api.selectedScrollSnap());
    return () => {
      api.off("select", onSelect);
      api.off("reInit", onReInit);
    };
  }, [api]);

  return (
    <section id={id} className="container-site scroll-mt-24">
      <div
        className={`mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2 sm:mb-6 sm:items-center ${
          accent
            ? "rounded-lg px-0 py-0 sm:bg-primary sm:px-6 sm:py-4 sm:text-primary-foreground sm:shadow-sm"
            : ""
        }`}
      >
        <div>
          {eyebrow && (
            <div
              className={`mb-1 font-bold uppercase tracking-[0.2em] ${
                accent ? "text-base text-accent sm:text-lg sm:text-white" : "text-sm text-accent sm:text-base"
              }`}
            >
              {eyebrow}
            </div>
          )}
          {title && (
            <h2
              className={`font-display font-bold tracking-tight ${
                accent ? "text-2xl text-foreground sm:text-3xl sm:text-white" : "text-2xl text-foreground sm:text-3xl"
              }`}
            >
              {title}
            </h2>
          )}
          {subtitle && (
            <p
              className={`mt-1 font-semibold ${
                accent ? "text-sm text-muted-foreground sm:text-base sm:text-white/95" : "text-sm text-muted-foreground sm:text-base"
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[3/4] animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-sm text-muted-foreground">
          Nenhum produto encontrado nesta categoria.
        </div>
      ) : (
        <>
          <Carousel
            setApi={setApi}
            opts={{ align: "start", slidesToScroll: 1, dragFree: false }}
            className="relative"
          >
            <CarouselContent className="-ml-3 sm:-ml-4">
              {products.map((p) => (
                <CarouselItem
                  key={p.node.id}
                  className="basis-1/2 pl-3 sm:basis-1/3 sm:pl-4 lg:basis-1/4 2xl:basis-1/5"
                >
                  <ProductCard product={p} />
                </CarouselItem>
              ))}
            </CarouselContent>
            {/* Setas de navegação — apenas no desktop */}
            <CarouselPrevious className="left-1 top-1/2 z-10 hidden h-10 w-10 bg-background/90 shadow-md backdrop-blur-sm hover:bg-background lg:flex" />
            <CarouselNext className="right-1 top-1/2 z-10 hidden h-10 w-10 bg-background/90 shadow-md backdrop-blur-sm hover:bg-background lg:flex" />
          </Carousel>

          {/* Indicadores de rolagem (mobile/tablet) */}
          {snaps > 1 && (
            <div className="mt-3 flex justify-center gap-1.5 lg:hidden">
              {Array.from({ length: snaps }).map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === index ? "w-5 bg-primary" : "w-1.5 bg-border"
                  }`}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
