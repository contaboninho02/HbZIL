import { Link } from "@tanstack/react-router";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
const colecao65 = { url: "/media/colecao-6-5-v3.png" };
const colecao85 = { url: "/media/colecao-8-5-v3.png" };
const colecao10 = { url: "/media/colecao-10-v3.png" };
const colecaoTriciclo = { url: "/media/colecao-triciclo-v3.png" };

const collections = [
  {
    title: "6.5 POLEGADAS",
    slug: "6-5-polegadas",
    image: colecao65,
  },
  {
    title: "8.5\" OFF ROAD",
    slug: "8-5-polegadas",
    image: colecao85,
  },
  {
    title: "10 POLEGADAS",
    slug: "10-polegadas",
    image: colecao10,
  },
  {
    title: "TRICICLO DRIFT",
    slug: "triciclo-drift",
    image: colecaoTriciclo,
  },
];

export function CollectionsGrid() {
  return (
    <section
      aria-label="Coleções"
      className="container-site"
    >
      {/* Mobile: carrossel com 2 cards visíveis, arrastável */}
      <Carousel opts={{ align: "start", loop: false }} className="sm:hidden">
        <CarouselContent className="-ml-4">
          {collections.map((c) => (
            <CarouselItem key={c.slug} className="basis-1/2 pl-4">
              <CollectionCard collection={c} />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {/* Desktop */}
      <div className="hidden gap-4 sm:grid sm:grid-cols-4 md:gap-5">
        {collections.map((c) => (
          <CollectionCard key={c.slug} collection={c} />
        ))}
      </div>
    </section>
  );
}

function CollectionCard({ collection }: { collection: (typeof collections)[0] }) {
  return (
    <Link
      to="/collections/$slug"
      params={{ slug: collection.slug }}
      aria-label={`Ver coleção ${collection.title}`}
      className="group flex flex-col"
    >
      <div className="relative aspect-square w-full overflow-hidden">
        <img
          src={collection.image.url}
          alt={collection.title}
          loading="lazy"
          width={700}
          height={700}
          className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      <span className="mt-2 flex w-full items-center justify-center rounded-full bg-primary px-4 py-2.5 text-center text-xs font-extrabold uppercase tracking-wide text-primary-foreground transition-colors group-hover:bg-primary/90 sm:text-sm">
        Ver coleção
      </span>
    </Link>
  );
}
