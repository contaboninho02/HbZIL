import { useEffect, useState } from "react";
import { Truck, ShieldCheck, Lock, Headphones } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";

const BENEFITS = [
  {
    icon: Truck,
    title: "Envio em até 48h",
    desc: "Despacho rápido para todo o Brasil.",
  },
  {
    icon: ShieldCheck,
    title: "Garantia de 12 meses",
    desc: "Cobertura completa contra defeitos.",
  },
  {
    icon: Lock,
    title: "Compra 100% segura",
    desc: "Pagamento criptografado e protegido.",
  },
  {
    icon: Headphones,
    title: "Atendimento especializado",
    desc: "Suporte humano para te ajudar.",
  },
];

export function TrustSection() {
  const [api, setApi] = useState<CarouselApi>();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setIndex(api.selectedScrollSnap());
    api.on("select", onSelect);
    setIndex(api.selectedScrollSnap());
    return () => { api.off("select", onSelect); };
  }, [api]);

  useEffect(() => {
    if (!api) return;
    const id = setInterval(() => api.scrollNext(), 4000);
    return () => clearInterval(id);
  }, [api]);

  const Card = ({ icon: Icon, title, desc }: typeof BENEFITS[0]) => (
    <div className="flex items-center gap-4 sm:gap-5">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary sm:h-14 sm:w-14">
        <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
      </span>
      <div className="min-w-0">
        <h3 className="text-base font-bold text-foreground sm:text-lg">
          {title}
        </h3>
        <p className="text-sm text-muted-foreground sm:text-base">
          {desc}
        </p>
      </div>
    </div>
  );

  return (
    <section className="mt-4 bg-background py-4 pb-2 sm:mt-10 sm:py-12 sm:pb-0 lg:mt-4 lg:pb-4 lg:pt-6">

      <div className="container-site">
        {/* Mobile carousel */}
        <div className="lg:hidden">
          <Carousel
            setApi={setApi}
            opts={{ align: "start", loop: true, slidesToScroll: 1 }}
            className="relative"
          >
            <CarouselContent className="-ml-4">
              {BENEFITS.map((b) => (
                <CarouselItem key={b.title} className="basis-full pl-4">
                  <div className="rounded-2xl border border-border bg-surface p-5">
                    <Card {...b} />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
          <div className="mt-2 flex justify-center gap-2">
            {BENEFITS.map((_, i) => (
              <span
                key={i}
                className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-primary" : "w-2 bg-border"}`}
              />
            ))}
          </div>
        </div>

        {/* Desktop grid */}
        <div className="hidden lg:grid lg:grid-cols-4 lg:gap-8">
          {BENEFITS.map((b) => (
            <Card key={b.title} {...b} />
          ))}
        </div>
      </div>
    </section>
  );
}
