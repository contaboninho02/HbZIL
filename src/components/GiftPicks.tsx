import { Link } from "@tanstack/react-router";
import { formatBRL, type ShopifyProduct } from "@/lib/shopify";
import { calcularParcelas, MAX_PARCELAS } from "@/lib/installments";
import { SeasonalBadge } from "@/components/SeasonalBadge";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

interface Props {
  products: ShopifyProduct[];
}

type Pick = {
  label: string;
  /** Produto agregador, com todas as variantes de cor. */
  handle: string;
};

const PICKS: Pick[] = [
  {
    label: "Hoverboard 6,5 Polegadas",
    handle: "skate-eletrico-hoverboard-6-5-polegadas-conexao-bluetooth-e-leds",
  },
  {
    label: "Hoverboard 8,5 Off-Road",
    handle: "hoverboard-8-5-offroad-com-bluetooth-e-led",
  },
  {
    label: "Hoverboard 10 Polegadas",
    handle: "skate-eletrico-hoverboard-10-polegadas-com-bluetooth",
  },
  {
    label: "Triciclo Elétrico Drift",
    handle: "triciclo-eletrico-drift-6-5-com-bluetooth-e-leds",
  },
  {
    label: "Bicicleta Elétrica X13 1000W",
    handle: "bicicleta-eletrica-x13-1000w-com-bluetooth-e-bateria-de-litio",
  },
  {
    label: "Bicicleta Elétrica GTS Super Power 500W",
    handle: "bicicleta-eletrica-super-power-500w",
  },
];

/**
 * "Escolha seu presente" — um destaque por categoria, com preço de comparação,
 * desconto, valor no Pix ou boleto, parcelamento e botão azul.
 */
export function GiftPicks({ products }: Props) {
  const picked: { pick: Pick; product: ShopifyProduct }[] = [];

  for (const pick of PICKS) {
    const product = products.find((p) => p.node.handle === pick.handle);
    if (product) picked.push({ pick, product });
  }

  if (picked.length === 0) return null;

  return (
    <section
      id="produtos"
      aria-label="Escolha seu presente"
      className="container-site scroll-mt-24"
    >
      <div className="mb-4 text-center sm:mb-6">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Escolha <span className="text-primary">seu presente</span>
        </h2>
        <p className="mt-1 text-sm font-medium text-muted-foreground sm:text-base">
          Os modelos mais desejados, prontos para surpreender.
        </p>
      </div>

      <Carousel opts={{ align: "start", loop: false }} className="pb-11 xl:pb-0">
        <CarouselContent className="-ml-3 sm:-ml-4">
        {picked.map(({ pick, product }) => {
          const node = product.node;
          const image = node.images.edges[0]?.node;
          const variant = node.variants.edges[0]?.node;
          const price = variant?.price ?? node.priceRange.minVariantPrice;
          const compareAt = node.compareAtPriceRange?.minVariantPrice;

          const priceNum = parseFloat(price.amount);
          const compareNum = compareAt ? parseFloat(compareAt.amount) : 0;
          const discount =
            compareNum > priceNum
              ? Math.round(((compareNum - priceNum) / compareNum) * 100)
              : 0;
          const pixPrice = priceNum * 0.9;
          const installment = calcularParcelas(priceNum)[MAX_PARCELAS - 1];

          return (
            <CarouselItem
              key={node.id}
              className="basis-1/2 pl-3 sm:basis-1/3 sm:pl-4 lg:basis-1/4 xl:basis-1/6"
            >
              <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_10px_30px_-24px_rgba(16,24,40,0.6)] transition-all hover:-translate-y-1 hover:shadow-lg">
              <Link
                to="/products/$handle"
                params={{ handle: node.handle }}
                className="relative block"
              >
                {discount > 0 ? (
                  <span className="absolute left-2.5 top-2.5 z-10 rounded-md bg-primary px-2 py-1 text-[10px] font-extrabold text-primary-foreground sm:text-xs">
                    -{discount}%
                  </span>
                ) : null}
                <div className="aspect-square overflow-hidden bg-white">
                  {image ? (
                    <img
                      src={image.url}
                      alt={image.altText ?? node.title}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : null}
                </div>
              </Link>

              <div className="flex flex-1 flex-col p-3 sm:p-4">
                <div className="mb-2 empty:hidden"><SeasonalBadge available={variant?.availableForSale ?? false} /></div>
                <Link
                  to="/products/$handle"
                  params={{ handle: node.handle }}
                  className="block"
                >
                   <h3 className="line-clamp-3 min-h-[3.625rem] text-sm font-extrabold leading-snug text-foreground transition-colors group-hover:text-primary sm:min-h-[4.125rem] sm:text-base">
                    {pick.label}
                  </h3>
                </Link>

                <div className="mt-2">
                  {compareNum > priceNum && compareAt ? (
                    <div className="text-[11px] font-medium text-muted-foreground line-through sm:text-xs">
                      {formatBRL(compareAt.amount, compareAt.currencyCode)}
                    </div>
                  ) : null}
                  <div className="font-display text-lg font-extrabold leading-tight text-foreground sm:text-2xl">
                    {formatBRL(price.amount, price.currencyCode)}
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold text-brand-green sm:text-xs">
                    {formatBRL(String(pixPrice), price.currencyCode)} no Pix ou Boleto
                  </div>
                  <div className="text-[10px] font-medium text-muted-foreground sm:text-[11px]">
                    ou {installment.n}x de {formatBRL(installment.parcela, price.currencyCode)}
                  </div>
                </div>

                <Link
                  to="/products/$handle"
                  params={{ handle: node.handle }}
                  className="mt-3 flex w-full items-center justify-center rounded-xl bg-primary py-2.5 text-xs font-extrabold uppercase tracking-wide text-primary-foreground transition-colors hover:bg-primary/90 sm:text-sm"
                >
                  Comprar
                </Link>
              </div>
              </div>
            </CarouselItem>
          );
        })}
        </CarouselContent>
        <CarouselPrevious className="-bottom-1 left-1/2 top-auto h-9 w-9 -translate-x-11 translate-y-0 bg-background shadow-sm xl:hidden" />
        <CarouselNext className="-bottom-1 left-1/2 right-auto top-auto h-9 w-9 translate-x-2 translate-y-0 bg-background shadow-sm xl:hidden" />
      </Carousel>
    </section>
  );
}
