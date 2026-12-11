import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";

export interface PromoItem {
  title: string;
  subtitle: string;
  slug: string;
  image: string;
}

/**
 * Cards promocionais azuis logo abaixo do hero (somente mobile),
 * com autoplay e indicadores.
 */
export function CollectionPromoCarousel({ items }: { items: PromoItem[] }) {
  const [api, setApi] = useState<CarouselApi>();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setIndex(api.selectedScrollSnap());
    api.on("select", onSelect);
    setIndex(api.selectedScrollSnap());
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  useEffect(() => {
    if (!api) return;
    const id = setInterval(() => api.scrollNext(), 5000);
    return () => clearInterval(id);
  }, [api]);

  if (items.length === 0) return null;

  return (
    <section aria-label="Destaques" className="px-4">
      <Carousel setApi={setApi} opts={{ align: "start", loop: true }} className="relative">
        <CarouselContent className="ml-0">
          {items.map((item) => (
            <CarouselItem key={item.slug} className="pl-0">
              <Link
                to="/collections/$slug"
                params={{ slug: item.slug }}
                className="flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 p-4 text-white shadow-md"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-lg font-black uppercase leading-tight tracking-wide">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium leading-snug text-white/90">
                    {item.subtitle}
                  </p>
                  <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold backdrop-blur-sm">
                    Ver modelos <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="h-32 w-32 shrink-0 overflow-hidden rounded-xl">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </div>
              </Link>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {items.length > 1 && (
        <div className="mt-2.5 flex justify-center gap-1.5">
          {items.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === index ? "w-5 bg-primary" : "w-1.5 bg-border"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
