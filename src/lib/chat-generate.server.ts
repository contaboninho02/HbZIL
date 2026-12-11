// Server-only: geração de texto do chat com tentativas automáticas e modelo
// reserva. Falhas transitórias (stream vazio, erro de rede/upstream, 429, 5xx)
// NÃO devem chegar ao cliente como "instabilidade": o servidor tenta de novo
// sozinho antes de desistir. Erros terminais (4xx como 402 sem crédito ou 400
// de requisição inválida) falham na hora — tentar de novo daria o mesmo erro.
import { stepCountIs, streamText, type ToolSet } from "ai";
import type { createAiProvider } from "./ai-gateway.server";

type GatewayProvider = ReturnType<typeof createAiProvider>;

type ChatMessage = { role: "user" | "assistant"; content: string };


const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Serializa o erro com nome, status HTTP e causa — para o log mostrar o motivo real. */
export function describeChatError(error: unknown): string {
  if (error instanceof Error) {
    const parts = [`${error.name}: ${error.message}`];
    const extra = error as { statusCode?: unknown; responseBody?: unknown; cause?: unknown };
    if (typeof extra.statusCode === "number") parts.push(`status=${extra.statusCode}`);
    if (typeof extra.responseBody === "string") {
      parts.push(`body=${extra.responseBody.slice(0, 300)}`);
    }
    if (extra.cause != null) parts.push(`cause=[${describeChatError(extra.cause)}]`);
    return parts.join(" | ");
  }
  return String(error);
}

/**
 * Só vale tentar de novo em falha transitória: erro de rede, stream vazio,
 * 429 (limite de requisições) ou 5xx (instabilidade do provedor). Qualquer
 * outro 4xx (402 sem crédito, 400 requisição inválida, 401/403) é terminal:
 * tentar de novo retornaria o mesmo erro e só faria o cliente esperar.
 */
function isTerminalChatError(error: unknown): boolean {
  let current: unknown = error;
  const seen = new Set<unknown>();
  while (current instanceof Error && !seen.has(current)) {
    seen.add(current);
    const status = (current as { statusCode?: unknown }).statusCode;
    if (typeof status === "number") {
      if (status === 429 || status >= 500) return false;
      if (status >= 400 && status < 500) return true;
      return false;
    }
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/**
 * Gera a resposta do chat com até 3 tentativas: 2 no modelo principal e, se
 * mesmo assim falhar, 1 no modelo reserva. Também trata resposta vazia como
 * falha (o modelo às vezes devolve stream sem conteúdo). Erros terminais não
 * são tentados de novo. Lança o último erro se todas falharem — quem chama
 * decide a mensagem de fallback ao cliente.
 */
export async function generateChatReply(options: {
  gateway: GatewayProvider;
  system: string;
  messages: ChatMessage[];
  tools: ToolSet;
  label: string;
}): Promise<string> {
  const { gateway, system, messages, tools, label } = options;
  const primary = process.env.AI_CHAT_MODEL;
  if (!primary) throw new Error("Missing AI_CHAT_MODEL");
  const fallback = process.env.AI_CHAT_FALLBACK_MODEL || primary;
  const attempts = [primary, primary, fallback];
  let lastError: unknown = new Error("unknown chat generation error");

  for (let i = 0; i < attempts.length; i++) {
    // O erro que chega pelo result.text costuma ser um NoOutputGeneratedError
    // genérico; o motivo real (ex.: 402 Payment Required) vem no onError.
    let streamError: unknown;
    try {
      const result = streamText({
        model: gateway(attempts[i]),
        system,
        messages,
        tools,
        stopWhen: stepCountIs(10),
        onError: ({ error }) => {
          streamError = error;
        },
      });
      const text = (await result.text).trim();
      if (!text) throw new Error("Model returned empty text");
      return text;
    } catch (error) {
      lastError = streamError ?? error;
      console.error(
        `[${label}] attempt ${i + 1}/${attempts.length} failed (model=${attempts[i]}): ${describeChatError(lastError)}`,
      );
      if (isTerminalChatError(lastError)) {
        console.error(`[${label}] terminal error — not retrying`);
        throw lastError;
      }
      if (i < attempts.length - 1) await sleep(i === 0 ? 700 : 1500);
    }
  }

  throw lastError;
}
