import { z } from "zod";

export const chatTokenSchema = z.string().regex(/^[a-zA-Z0-9-]{16,64}$/);

export const chatTopics = ["produto", "rastreio", "garantia", "outros"] as const;
export type ChatTopic = (typeof chatTopics)[number];

export const chatLeadSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome").max(80, "Nome muito longo"),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9()\s+\-.]{8,20}$/, "Informe um WhatsApp válido com DDD"),
  email: z.string().trim().email("Informe um e-mail válido").max(255),
});
export type ChatLead = z.infer<typeof chatLeadSchema>;

export const startChatSchema = z.object({
  token: chatTokenSchema,
  topic: z.enum(chatTopics),
  device: z.string().max(20).optional(),
  sessionId: z.string().max(64).optional(),
  lead: chatLeadSchema,
});

export const pollChatSchema = z.object({
  token: chatTokenSchema,
  after: z.string().max(40).optional(),
});

export const humanMessageSchema = z.object({
  token: chatTokenSchema,
  content: z.string().trim().min(1).max(2000),
});

export type ChatRole = "visitor" | "bot" | "admin";
export type ChatMode = "bot" | "human" | "human_ai";

export interface ChatMessageDTO {
  id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}

// Nomes neutros de atendentes — cada conversa ganha um nome, então nunca
// parece que é sempre a mesma pessoa atendendo.
export const ATTENDANT_NAMES = [
  "Rosangela",
  "Camila",
  "Patricia",
  "Aline",
  "Juliana",
  "Fernanda",
  "Beatriz",
  "Vanessa",
] as const;

export function pickAttendantName(exclude?: string | null): string {
  const pool = ATTENDANT_NAMES.filter((n) => n !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function chatGreeting(topic: ChatTopic, name: string, visitorName?: string | null): string {
  const firstName = visitorName?.trim().split(/\s+/)[0];
  const hi = firstName ? `Oi, ${firstName}!` : "Oi!";
  switch (topic) {
    case "produto":
      return `${hi} 👋 Aqui é a ${name}, do time da Hoverboard Brasil. Me conta o que você quer saber sobre nossos modelos: tamanhos, autonomia, preço, formas de pagamento... pode perguntar!`;
    case "rastreio":
      return `${hi} 📦 Aqui é a ${name}. Pra consultar seu pedido, me envia o **e-mail usado na compra** e o **número do pedido** que eu já verifico pra você.`;
    case "garantia":
      return `${hi} Aqui é a ${name}. Posso te ajudar com **garantia, trocas e devoluções**. Qual é a sua dúvida?`;
    default:
      return `${hi} 👋 Aqui é a ${name}, da Hoverboard Brasil. Como posso te ajudar hoje?`;
  }
}
