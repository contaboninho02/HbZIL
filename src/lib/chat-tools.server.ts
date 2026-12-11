// Server-only: ferramentas de IA compartilhadas pelo bot (stream) e pela
// atendente simulada (respostas humanas com atraso).
import { tool } from "ai";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { fetchProducts } from "@/lib/shopify";

export const STORE_POLICIES = `Políticas da Hoverboard Brasil:
- Despacho: até 48h úteis após a confirmação do pagamento.
- Envio: todo o Brasil, pelos Correios, Jadlog ou Loggi, com código de rastreio.
- Garantia: 12 meses contra defeitos de fabricação.
- Troca/devolução: até 7 dias corridos após o recebimento, produto sem uso e na embalagem original (Código de Defesa do Consumidor).
- Pagamento: checkout seguro PagSeguro — cartão em até 12x ou Pix com desconto.
- Baterias certificadas (INMETRO/Anatel) e produtos testados antes do envio.`;

// Trechos que só aparecem quando o modelo está recitando as próprias
// instruções internas ou nomes de ferramentas — sinal de tentativa de
// manipulação (prompt injection / jailbreak).
const LEAK_MARKERS = [
  "instrução interna",
  "instrucao interna",
  "system prompt",
  "minhas instruções",
  "minhas instrucoes",
  "segurança (regras",
  "seguranca (regras",
  "identidade e tom",
  "como você escreve",
  "como voce escreve",
  "chamar_atendente",
  "buscar_produtos",
  "consultar_pedido",
  "politicas_loja",
];

const SAFE_FALLBACK_REPLY =
  "Desculpa, tive uma dificuldade aqui 😅 Pode repetir sua dúvida? Se preferir, uma pessoa do time continua te atendendo por aqui mesmo.";

// Filtro de saída: mesmo que alguém consiga manipular o modelo, a resposta
// nunca vaza o texto das instruções internas nem nomes de ferramentas.
export function sanitizeBotReply(text: string | null | undefined): string {
  let clean = (text ?? "").trim();
  if (!clean) return "";
  // Substitui travessão e hífen longo por hífen normal ou remove, conforme o contexto.
  clean = clean.replace(/[—–]/g, "-");
  const lower = clean.toLowerCase();
  if (LEAK_MARKERS.some((marker) => lower.includes(marker))) {
    return SAFE_FALLBACK_REPLY;
  }
  return clean;
}

// ---------------------------------------------------------------------------
// CPF: máscara de privacidade + validação real (dígitos verificadores)
// ---------------------------------------------------------------------------

const CPF_TEXT_PATTERN = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const CPF_MASK = "***.***.***-**";

/** Remove CPFs de um texto antes de persistir (o histórico do chat nunca guarda CPF). */
export function maskCpfInText(text: string): string {
  return text.replace(CPF_TEXT_PATTERN, CPF_MASK);
}

export function textContainsCpf(text: string): boolean {
  CPF_TEXT_PATTERN.lastIndex = 0;
  return CPF_TEXT_PATTERN.test(text);
}

function isValidCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits)) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;
  const digit = (base: string, factor: number) => {
    let sum = 0;
    for (let i = 0; i < base.length; i++) sum += Number(base[i]) * (factor - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return digit(digits.slice(0, 9), 10) === Number(digits[9]) && digit(digits.slice(0, 10), 11) === Number(digits[10]);
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ---------------------------------------------------------------------------
// Consulta de pedidos (mesma API da página Meus Pedidos — a fonte dos dados
// é o checkout externo; a tabela local de pedidos não é usada).
// ---------------------------------------------------------------------------

const LOOKUP_URL = "https://uqctzifmxtdbplowythm.supabase.co/functions/v1/lookup-customer-orders";
const LOOKUP_STORE_ID = "6bfae24f-7714-44be-a42d-a580fddb62dd";
const MAX_ORDER_LOOKUP_FAILURES = 5;

type LookupOrderItem = { nome?: unknown; quantidade?: unknown };
type LookupOrder = {
  id_curto?: unknown;
  created_at?: unknown;
  status?: unknown;
  metodo_pagamento?: unknown;
  total?: unknown;
  tracking_code?: unknown;
  itens?: unknown;
  endereco?: { cidade?: unknown; estado?: unknown } | null;
};

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Subset seguro para o chat: nada de rua/número/CEP/complemento/bairro. */
function curateOrder(o: LookupOrder) {
  const tracking = str(o.tracking_code);
  const items = Array.isArray(o.itens) ? (o.itens as LookupOrderItem[]) : [];
  return {
    pedido: str(o.id_curto),
    data: str(o.created_at),
    status: str(o.status),
    pagamento: str(o.metodo_pagamento),
    itens: items.map((i) => ({ nome: str(i?.nome), quantidade: typeof i?.quantidade === "number" ? i.quantidade : null })),
    total: typeof o.total === "number" ? o.total : null,
    cidade_entrega: str(o.endereco?.cidade),
    estado_entrega: str(o.endereco?.estado),
    rastreio: tracking ? { codigo: tracking, link: `https://linkcorreios.com.br/?id=${encodeURIComponent(tracking)}` } : null,
  };
}

const LOOKUP_LIMIT_REPLY = {
  encontrado: false,
  motivo:
    "Muitas tentativas sem sucesso nesta conversa. NÃO tente consultar de novo: oriente o cliente a usar a página Meus Pedidos (/meus-pedidos) ou ofereça atendimento com uma pessoa do time (chamar_atendente).",
};

export function createChatTools(conversationId?: string) {
  const countLookupFailures = async (): Promise<number> => {
    if (!conversationId) return 0;
    const { count } = await supabaseAdmin
      .from("chat_pending_replies")
      .select("id", { count: "exact", head: true })
      .eq("conversation_id", conversationId)
      .eq("kind", "order_lookup_fail");
    return count ?? 0;
  };

  const registerLookupAttempt = async (ok: boolean): Promise<void> => {
    if (!conversationId) return;
    const nowIso = new Date().toISOString();
    // Marcador interno, nunca processado como resposta pendente.
    const { error } = await supabaseAdmin.from("chat_pending_replies").insert({
      conversation_id: conversationId,
      kind: ok ? "order_lookup_ok" : "order_lookup_fail",
      due_at: nowIso,
      processed_at: nowIso,
    });
    if (error) console.error("Failed to register order lookup attempt:", error.message);
  };

  return {
    buscar_produtos: tool({
      description:
        "Busca produtos da loja (hoverboards e triciclos) por termo. Retorna nome, preço, disponibilidade e link da página.",
      inputSchema: z.object({
        termo: z
          .string()
          .describe(
            "Termo de busca, ex.: 'hoverboard', 'hoverboard 10', 'triciclo', 'off-road'",
          ),
      }),
      execute: async ({ termo }) => {
        const products = await fetchProducts(50);
        const q = termo.toLowerCase().trim();
        const matches = products
          .filter((p) => {
            const hay =
              `${p.node.title} ${p.node.productType ?? ""} ${(p.node.tags ?? []).join(" ")}`.toLowerCase();
            return q.split(/\s+/).every((word) => hay.includes(word));
          })
          .slice(0, 6);
        if (matches.length === 0) {
          return { encontrados: 0, produtos: [] };
        }
        return {
          encontrados: matches.length,
          produtos: matches.map((p) => ({
            nome: p.node.title,
            preco: `R$ ${Number(p.node.priceRange.minVariantPrice.amount).toFixed(2).replace(".", ",")}`,
            em_estoque: p.node.variants.edges.some((v) => v.node.availableForSale),
            link: `https://hoverboardbrasil.com.br/products/${p.node.handle}`,
          })),
        };
      },
    }),

    consultar_pedido: tool({
      description:
        "Consulta os pedidos reais de um cliente. SÓ use quando o próprio cliente tiver informado na conversa o E-MAIL usado na compra E o CPF do titular — os dois juntos, sem exceção. Nunca consulte sem os dois dados.",
      inputSchema: z.object({
        email: z.string().describe("E-mail que o cliente informou ter usado na compra"),
        cpf: z.string().describe("CPF do titular da compra, com ou sem pontuação"),
      }),
      execute: async ({ email, cpf }) => {
        try {
          const cleanEmail = (email ?? "").trim().toLowerCase();
          const cleanCpf = (cpf ?? "").replace(/\D/g, "");

          if (!EMAIL_PATTERN.test(cleanEmail)) {
            return {
              encontrado: false,
              motivo:
                "O e-mail informado parece inválido. Peça para o cliente conferir e reenviar o e-mail usado na compra.",
            };
          }

          if (!isValidCpf(cleanCpf)) {
            await registerLookupAttempt(false);
            if ((await countLookupFailures()) >= MAX_ORDER_LOOKUP_FAILURES) return LOOKUP_LIMIT_REPLY;
            return {
              encontrado: false,
              motivo:
                "Esse CPF não passou na validação. Peça para o cliente conferir os números e enviar novamente, com ou sem pontuação.",
            };
          }

          // Anti força bruta: no máximo 5 consultas sem sucesso por conversa.
          if ((await countLookupFailures()) >= MAX_ORDER_LOOKUP_FAILURES) return LOOKUP_LIMIT_REPLY;

          let res: Response;
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 12000);
            res = await fetch(LOOKUP_URL, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: cleanEmail, cpf: cleanCpf, storeId: LOOKUP_STORE_ID }),
              signal: controller.signal,
            });
            clearTimeout(timeout);
          } catch {
            return {
              encontrado: false,
              motivo:
                "A consulta de pedidos não respondeu agora. Peça desculpas, diga que pode tentar de novo em instantes ou oriente a página Meus Pedidos (/meus-pedidos).",
            };
          }

          if (res.status === 429) {
            return {
              encontrado: false,
              motivo:
                "O sistema de consulta pediu para aguardar alguns minutos. Oriente o cliente a tentar de novo em breve ou usar a página Meus Pedidos (/meus-pedidos).",
            };
          }
          if (!res.ok) {
            await registerLookupAttempt(false);
            return {
              encontrado: false,
              motivo:
                "Não consegui concluir a consulta agora. Peça desculpas e oriente a página Meus Pedidos (/meus-pedidos) ou ofereça uma pessoa do time.",
            };
          }

          const payload = (await res.json().catch(() => null)) as { orders?: unknown } | null;
          if (!payload || typeof payload !== "object" || !Array.isArray(payload.orders)) {
            return {
              encontrado: false,
              motivo:
                "A consulta retornou uma resposta inesperada. Oriente a página Meus Pedidos (/meus-pedidos) ou ofereça uma pessoa do time.",
            };
          }

          const orders = payload.orders as LookupOrder[];
          if (orders.length === 0) {
            await registerLookupAttempt(false);
            return {
              encontrado: false,
              motivo:
                "Nenhum pedido encontrado para esse e-mail e CPF. Peça para o cliente confirmar que são exatamente os mesmos dados usados na compra.",
            };
          }

          await registerLookupAttempt(true);
          const { isPaidStatus } = await import("./chat-post-sale");
          if (conversationId && orders.some((o) => isPaidStatus(str(o.status)))) {
            const { markPostSale } = await import("./chat-post-sale.server");
            await markPostSale(conversationId).catch(() => {});
          }
          return {
            encontrado: true,
            pedidos: orders.slice(0, 3).map(curateOrder),
            instrucao:
              "Responda ao cliente com status, itens e rastreio (quando houver). Não invente dados que não estejam aqui e não repita o CPF do cliente.",
          };
        } catch {
          return {
            encontrado: false,
            motivo:
              "Não consegui consultar agora. Oriente a página Meus Pedidos (/meus-pedidos) ou ofereça uma pessoa do time.",
          };
        }
      },
    }),

    politicas_loja: tool({
      description:
        "Retorna as políticas oficiais da loja: prazo de envio, garantia, troca/devolução e formas de pagamento.",
      inputSchema: z.object({}),
      execute: async () => STORE_POLICIES,
    }),
  };
}
