import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { fetchProducts } from "@/lib/shopify";
import { ProductCard } from "@/components/ProductCard";
import { RouteErrorFallback } from "@/components/RouteErrorFallback";

const CATEGORIES: Record<string, { title: string; subtitle: string; filter: (title: string) => boolean }> = {
  "6-5-polegadas": {
    title: "Hoverboards 6,5 polegadas",
    subtitle: "Ideais para iniciantes e crianças, leves, com LEDs e Bluetooth.",
    filter: (t) => /6[.,]?5/i.test(t) && !/triciclo/i.test(t),
  },
  "8-5-polegadas": {
    title: "Hoverboards 8,5 polegadas Offroad",
    subtitle: "Pneus reforçados para qualquer terreno.",
    filter: (t) => /8[.,]?5/i.test(t),
  },
  "10-polegadas": {
    title: "Hoverboards 10 polegadas",
    subtitle: "Mais estabilidade e autonomia.",
    filter: (t) => /10\s*polegadas/i.test(t),
  },
  "triciclo-drift": {
    title: "Triciclos Drift",
    subtitle: "A experiência drift que toda criança quer.",
    filter: (t) => /triciclo|drift/i.test(t),
  },
  autopropelidos: {
    title: "Autopropelidos",
    subtitle: "Bicicletas elétricas para liberdade em todos os caminhos.",
    filter: (t) => /scooter|bicicleta\s+el[eé]trica|x13|super\s*power/i.test(t),
  },
  acessorios: {
    title: "Acessórios",
    subtitle: "Carregadores, capas e mais.",
    filter: (t) => /carregador|capa|acess/i.test(t),
  },
};

const productsQuery = queryOptions({
  queryKey: ["products", "all"],
  queryFn: () => fetchProducts(60),
  staleTime: 1000 * 60 * 5,
});

export const Route = createFileRoute("/collections/$slug")({
  head: ({ params }) => {
    const cat = CATEGORIES[params.slug];
    const title = cat ? `${cat.title} | Hoverboard Brasil` : "Coleções | Hoverboard Brasil";
    const description = cat?.subtitle ?? "Conheça as coleções da Hoverboard Brasil.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  component: CategoryPage,
  errorComponent: RouteErrorFallback,
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-black text-foreground">Categoria não encontrada</h1>
      <Link to="/" className="mt-6 inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">
        Voltar à home
      </Link>
    </div>
  ),
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { data: products } = useSuspenseQuery(productsQuery);
  const cat = CATEGORIES[slug];

  if (!cat) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-black text-foreground">Categoria não encontrada</h1>
        <Link to="/" className="mt-6 inline-block rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">
          Voltar à home
        </Link>
      </div>
    );
  }

  const filtered = products.filter((p) => cat.filter(p.node.title));

  return (
    <div className="container-site py-10">
      <div className="mb-8">
        <div className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-primary">
          Categoria
        </div>
        <h1 className="font-display text-3xl font-black tracking-tight text-foreground sm:text-4xl">
          {cat.title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{cat.subtitle}</p>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface/40 p-12 text-center text-sm text-muted-foreground">
          Nenhum produto disponível nesta categoria.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((p) => (
            <ProductCard key={p.node.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
