import { useEffect, useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";

const CHUNK_ERROR_RE =
  /dynamically imported module|Importing a module script|error loading dynamically imported/i;

/**
 * Orçamento de tentativas automáticas por URL.
 * Fica em escopo de módulo porque o error boundary remonta a cada retry —
 * refs/state locais não sobrevivem à remontagem.
 */
const retryLog = new Map<string, { count: number; ts: number }>();
const MAX_AUTO_RETRIES = 2;
const BUDGET_WINDOW_MS = 30_000;

/** Retorna o índice da tentativa (0, 1, …) ou null quando o orçamento acabou. */
function consumeAutoRetry(key: string): number | null {
  const now = Date.now();
  const entry = retryLog.get(key);
  if (!entry || now - entry.ts > BUDGET_WINDOW_MS) {
    retryLog.set(key, { count: 1, ts: now });
    return 0;
  }
  if (entry.count > MAX_AUTO_RETRIES) return null;
  const attempt = entry.count;
  entry.count += 1;
  entry.ts = now;
  return attempt;
}

/**
 * Fallback de erro para rotas de catálogo. Falhas transitórias (rede móvel,
 * chunk desatualizado após deploy) NUNCA mostram tela de erro: o visitante vê
 * apenas um carregamento neutro enquanto a página tenta de novo sozinha.
 * Só exibe a tela manual se todas as tentativas falharem.
 */
export function RouteErrorFallback({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  const [autoRetrying, setAutoRetrying] = useState(true);
  const normalizedError = error instanceof Error ? error : new Error(String(error));

  useEffect(() => {
    console.error("route_error_fallback", normalizedError);
  }, [normalizedError]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const key = window.location.pathname;
    const message = normalizedError.message;

    // Chunk da rota falhou (rede ou build desatualizado após deploy): reload 1x
    if (CHUNK_ERROR_RE.test(message)) {
      try {
        const flag = `hb_chunk_reload:${key}`;
        if (!sessionStorage.getItem(flag)) {
          sessionStorage.setItem(flag, "1");
          window.location.reload();
          return;
        }
      } catch {
        /* sessionStorage indisponível — segue para o retry normal */
      }
    }

    const attempt = consumeAutoRetry(key);
    if (attempt === null) {
      setAutoRetrying(false);
      return;
    }
    const delay = attempt === 0 ? 400 : 1500;
    const t = setTimeout(() => {
      router.invalidate();
      reset();
    }, delay);
    return () => clearTimeout(t);
  }, [normalizedError, reset, router]);

  if (autoRetrying) {
    return (
      <div
        className="flex min-h-[60vh] items-center justify-center"
        role="status"
        aria-label="Carregando"
      >
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-bold text-foreground">
        Não conseguimos carregar esta página
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Verifique sua conexão com a internet e tente novamente.
      </p>
      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          onClick={() => {
            retryLog.clear();
            router.invalidate();
            reset();
          }}
          className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground"
        >
          Tentar novamente
        </button>
        <Link
          to="/"
          className="rounded-full border border-border px-5 py-2.5 text-sm font-bold text-foreground"
        >
          Voltar à loja
        </Link>
      </div>
    </div>
  );
}
