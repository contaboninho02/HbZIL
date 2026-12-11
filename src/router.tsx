import { QueryClient } from "@tanstack/react-query";
import { createRouter, isNotFound } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Falhas transitórias (rede móvel, hiccup da API) tentam de novo
        // automaticamente; notFound() não é repetido (recurso inexistente).
        retry: (failureCount, error) => !isNotFound(error) && failureCount < 2,
        retryDelay: (attempt) => Math.min(500 * (attempt + 1), 2000),
      },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Pré-carrega a rota no toque/hover — além de mais rápido, eventuais
    // retries acontecem antes mesmo do usuário clicar.
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
  });

  return router;
};
