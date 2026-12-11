import { Link } from "@tanstack/react-router";
const card65 = { url: "/media/natal-aventura-6-5.png" };
const card85 = { url: "/media/natal-aventura-8-5.png" };
const card10 = { url: "/media/natal-aventura-10.png" };
const cardTri = { url: "/media/natal-aventura-triciclo.png" };
const cardAutopropelidos = { url: "/media/natal-aventura-autopropelidos.png" };
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";

type Card = {
  slug: string;
  label: string;
  image: string;
};

const CARDS: Card[] = [
  { slug: "6-5-polegadas", label: "Hoverboards 6,5 polegadas", image: card65.url },
  { slug: "8-5-polegadas", label: "Hoverboards 8,5 Off-Road", image: card85.url },
  { slug: "10-polegadas", label: "Hoverboards 10 polegadas", image: card10.url },
  { slug: "triciclo-drift", label: "Triciclos Drift", image: cardTri.url },
  { slug: "autopropelidos", label: "Autopropelidos", image: cardAutopropelidos.url },
];

/**
 * "Qual aventura combina com você?" — artes completas por coleção.
 * Cada arte já contém título, frase e botão; o card inteiro é clicável.
 */
export function AdventureCards() {
  return (
    <section aria-label="Qual aventura combina com você?" className="container-site">
      <div className="mb-4 text-center sm:mb-6">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Qual aventura <span className="text-primary">combina com você?</span>
        </h2>
        <p className="mt-1 text-sm font-medium text-muted-foreground sm:text-base">
          Hoverboards e triciclos para todas as idades e estilos.
        </p>
      </div>

      <Carousel opts={{ align: "start", loop: false }}>
        <CarouselContent className="-ml-3 sm:-ml-4">
        {CARDS.map((c) => (
          <CarouselItem key={c.slug} className="basis-[78%] pl-3 min-[430px]:basis-1/2 sm:basis-1/3 sm:pl-4 lg:basis-1/5">
            <Link
              to="/collections/$slug"
              params={{ slug: c.slug }}
              aria-label={`Ver modelos ${c.label}`}
              className="group block overflow-hidden rounded-2xl transition-transform duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-24px_rgba(16,24,40,0.5)]"
            >
              <img
                src={c.image}
                alt={c.label}
                loading="lazy"
                className="block h-auto w-full"
              />
            </Link>
          </CarouselItem>
        ))}
        </CarouselContent>
      </Carousel>
    </section>
  );
}
