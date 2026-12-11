import { useEffect, useRef, useState } from "react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
const heroPs5Asset = { url: "/media/hero-sorteio-ps5-gta6-v2.png" };
const heroTriciclosAsset = { url: "/media/hero-triciclos-blackfriday.png" };

const INTERVAL_MS = 4000;

const SLIDES = [
  {
    src: heroPs5Asset.url,
    href: "#produtos",
    alt: "Compre qualquer produto e concorra a um PS5 com 2 controles e GTA 6. Oferta válida até 12/12",
    ariaLabel:
      "Promoção Hoverboard Brasil: compre qualquer produto e concorra a um PS5 com 2 controles e GTA 6. Oferta válida até 12/12",
  },
  {
    src: heroTriciclosAsset.url,
    href: "/collections/triciclo-drift",
    alt: "Black Friday Triciclos Drift: ofertas de outro planeta com até 60% off",
    ariaLabel:
      "Black Friday Triciclos Drift: ofertas de outro planeta com até 60% off. Explorar agora",
  },
];

export function HeroBanner() {
  const [api, setApi] = useState<CarouselApi>();
  const [selected, setSelected] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setSelected(api.selectedScrollSnap());
    api.on("select", onSelect);
    api.on("reInit", onSelect);
    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  useEffect(() => {
    if (!api) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const start = () => {
      if (timerRef.current) return;
      timerRef.current = setInterval(() => {
        if (!document.hidden) api.scrollNext();
      }, INTERVAL_MS);
    };
    const stop = () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };

    start();
    document.addEventListener("visibilitychange", start);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", start);
    };
  }, [api]);

  return (
    <section className="w-full bg-navy">
      <Carousel
        setApi={setApi}
        opts={{ align: "start", loop: true }}
        className="w-full"
      >
        <CarouselContent className="ml-0">
          {SLIDES.map((slide, index) => (
            <CarouselItem key={slide.src} className="pl-0">
              <a
                href={slide.href}
                aria-label={slide.ariaLabel}
                className="block aspect-[3/1] w-full overflow-hidden"
                tabIndex={index === selected ? 0 : -1}
              >
                <img
                  src={slide.src}
                  alt={slide.alt}
                  className={cn(
                    "block h-full w-full object-fill transition-opacity duration-500",
                    index === selected ? "opacity-100" : "opacity-0",
                  )}
                  loading="eager"
                  fetchPriority="high"
                />
              </a>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </section>
  );
}
