import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { fetchProducts } from "@/lib/shopify";
import { RouteErrorFallback } from "@/components/RouteErrorFallback";
import { ProductCard } from "@/components/ProductCard";
import { Search } from "lucide-react";

const searchSchema = z.object({
  q: z
    .string()
    .max(100)
    .optional()
    .default("")
    .transform((v) => v ?? ""),
});

// Remove caracteres que quebram a sintaxe de query do Shopify GraphQL
function sanitizeSearchTerm(raw: string): string {
  return raw
    .replace(/[*()"\\:]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

const searchQuery = (q: string) =>
  queryOptions({
    queryKey: ["search", q],
    queryFn: async () => {
      const clean = sanitizeSearchTerm(q);
      // Sem termo: lista todos os produtos (usado pelo "Ver todos" da home)
      if (!clean) return fetchProducts(50);
      const shopifyQuery = `title:*${clean}* OR vendor:*${clean}* OR product_type:*${clean}* OR tag:*${clean}*`;
      return fetchProducts(50, shopifyQuery);
    },
    staleTime: 1000 * 60,
  });

export const Route = createFileRoute("/search")({
  validateSearch: (search): { q: string } => searchSchema.parse(search),
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(searchQuery(deps.q)),
  head: ({ loaderData, params }) => ({
    meta: [
      { title: `Hoverboard Brasil - Mobilidade Elétrica` },
      { name: "description", content: `Resultados de busca na loja Hoverboard Brasil.` },
    ],
  }),
  component: SearchPage,
  errorComponent: RouteErrorFallback,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: products } = useSuspenseQuery(searchQuery(q));

  return (
    <div className="container-site py-12">
      <h1 className="font-display text-3xl font-black text-foreground sm:text-4xl">
        Buscar
      </h1>

      <form
        className="mt-6 flex items-center gap-2 rounded-full border border-border bg-surface/60 p-1.5 backdrop-blur focus-within:border-accent/50"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const value = String(fd.get("q") || "");
          navigate({ search: { q: value } });
        }}
      >
        <Search className="ml-3 h-4 w-4 text-muted-foreground" />
        <input
          name="q"
          defaultValue={q}
          placeholder="O que você procura?"
          className="flex-1 bg-transparent px-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
        />
        <button
          type="submit"
          className="rounded-full bg-gradient-neon px-5 py-2.5 text-sm font-bold text-background hover:brightness-110"
        >
          Buscar
        </button>
      </form>

      <div className="mt-8">
        {products.length === 0 ? (
          <p className="text-muted-foreground">
            Nenhum produto encontrado para “{q}”.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {q.trim()
                ? `${products.length} resultado${products.length === 1 ? "" : "s"} para “${q}”.`
                : "Todos os produtos"}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
              {products.map((p) => (
                <ProductCard key={p.node.id} product={p} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
