import { normalizeContacts, postSaleReply } from "./chat-post-sale";

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}

/** Marca a conversa como pós-venda e grava o contato do cliente. */
export async function markPostSale(conversationId: string): Promise<void> {
  const db = await admin();
  const { data: conv } = await db
    .from("chat_conversations")
    .update({ post_sale: true })
    .eq("id", conversationId)
    .select("visitor_email, visitor_phone")
    .maybeSingle();
  const contacts = normalizeContacts(conv?.visitor_email, conv?.visitor_phone);
  if (contacts.length) {
    await db
      .from("chat_post_sale_contacts")
      .upsert(contacts.map((contact) => ({ contact })), { onConflict: "contact", ignoreDuplicates: true });
  }
}

/** Situação do contato: desconhecido, conhecido ou já orientado antes. */
export async function contactStatus(
  email?: string | null,
  phone?: string | null,
): Promise<"unknown" | "known" | "notified"> {
  const contacts = normalizeContacts(email, phone);
  if (!contacts.length) return "unknown";
  const db = await admin();
  const { data } = await db.from("chat_post_sale_contacts").select("notified_at").in("contact", contacts);
  if (!data?.length) return "unknown";
  return data.some((r) => r.notified_at) ? "notified" : "known";
}

/** Responde com texto pronto (sem IA), atualiza contadores e encerra se preciso. */
export async function sendPostSaleReply(conv: {
  id: string;
  post_sale_replies: number;
  visitor_email?: string | null;
  visitor_phone?: string | null;
}): Promise<string> {
  const db = await admin();
  const { text, close } = postSaleReply(conv.post_sale_replies);
  const now = new Date().toISOString();
  await db.from("chat_messages").insert({ conversation_id: conv.id, role: "bot", content: text });
  await db
    .from("chat_conversations")
    .update({
      post_sale: true,
      post_sale_replies: conv.post_sale_replies + 1,
      last_message_at: now,
      ...(close ? { status: "closed" } : {}),
    })
    .eq("id", conv.id);
  await db.from("chat_pending_replies").delete().eq("conversation_id", conv.id).is("processed_at", null);
  const contacts = normalizeContacts(conv.visitor_email, conv.visitor_phone);
  if (contacts.length) {
    await db
      .from("chat_post_sale_contacts")
      .upsert(contacts.map((contact) => ({ contact, notified_at: now })), { onConflict: "contact" });
  }
  return text;
}
