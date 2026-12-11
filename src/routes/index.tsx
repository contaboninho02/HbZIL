import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { fetchProducts } from "@/lib/shopify";
import { HeroBanner } from "@/components/HeroBanner";

import { AdventureCards } from "@/components/AdventureCards";
import { GiftPicks } from "@/components/GiftPicks";
import { RibbonSeal } from "@/components/RibbonSeal";
import { HomeTrustBar } from "@/components/HomeTrustBar";
import { StoreSection } from "@/components/StoreSection";
import { ReviewsSection } from "@/components/ReviewsSection";
import { FaqSection } from "@/components/FaqSection";
import { RouteErrorFallback } from "@/components/RouteErrorFallback";


const productsQuery = queryOptions({
  queryKey: ["products", "all"],
  queryFn: () => fetchProducts(50),
  staleTime: 1000 * 60 * 5,
});


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hoverboard Brasil - Mobilidade Elétrica" },
      {
        name: "description",
        content:
          "Hoverboards 6,5\", 8,5\" Offroad, 10\" e Triciclos Drift com garantia de 1 ano e envio para todo Brasil.",
      },
      { property: "og:title", content: "Hoverboard Brasil, diversão segura para toda família" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content:
          "Hoverboards certificados com Bluetooth, LEDs e garantia. Diversão que toda criança quer.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  component: HomePage,
  errorComponent: RouteErrorFallback,
});

function HomePage() {
  const { data: products } = useSuspenseQuery(productsQuery);


  return (
    <div className="flex flex-col gap-6 pb-6 sm:gap-10 sm:pb-10">
      <div>
        <HeroBanner />
        <HomeTrustBar />
      </div>

      <AdventureCards />

      {/* Usa a lista completa: os cards apontam para os produtos com variantes de cor */}
      <GiftPicks products={products} />

      <RibbonSeal />

      <StoreSection />

      <ReviewsSection />

      <FaqSection />
    </div>
  );

}
