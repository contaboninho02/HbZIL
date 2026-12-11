import { createServerFn } from "@tanstack/react-start";
import {
  chatGreeting,
  humanMessageSchema,
  pickAttendantName,
  pollChatSchema,
  startChatSchema,
} from "./chat.schemas";

// Visitor: start (or resume) the conversation for this browser tab.
export const startChat = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => startChatSchema.parse(input))
  .handler(async ({ data }) => {
    const { isChatEnabled } = await import("@/lib/chat-settings.server");
    if (!(await isChatEnabled())) {
      throw new Error("O atendimento online está temporariamente desativado.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: existing } = await supabaseAdmin
      .from("chat_conversations")
      .select("id, mode, status, attendant_name")
      .eq("session_token", data.token)
      .maybeSingle();
    if (existing) {
      return {
        conversationId: existing.id,
        mode: existing.mode as "bot" | "human" | "human_ai",
        status: existing.status as "open" | "closed",
        attendantName: (existing.attendant_name as string | null) ?? null,
        greeting: null,
      };
    }

    let city: string | null = null;
    let device = data.device ?? null;
    if (data.sessionId) {
      const { data: sess } = await supabaseAdmin
        .from("site_sessions")
        .select("city, state, device")
        .eq("session_id", data.sessionId)
        .maybeSingle();
      if (sess) {
        city = [sess.city, sess.state].filter(Boolean).join("/") || null;
        device = device ?? sess.device ?? null;
      }
    }

    const attendantName = pickAttendantName();
    const { contactStatus } = await import("@/lib/chat-post-sale.server");
    const known = await contactStatus(data.lead.email, data.lead.phone);
    const { data: conv, error } = await supabaseAdmin
      .from("chat_conversations")
      .insert({
        session_token: data.token,
        topic: data.topic,
        visitor_device: device,
        visitor_city: city,
        visitor_name: data.lead.name,
        visitor_phone: data.lead.phone,
        visitor_email: data.lead.email,
        attendant_name: attendantName,
        post_sale: known !== "unknown",
        // Já orientado antes: recebe só a mensagem fixa e a conversa fecha.
        ...(known === "notified" ? { status: "closed", post_sale_replies: 3 } : {}),
      })
      .select("id, mode, status")
      .single();
    if (error) throw new Error(error.message);

    const { POST_SALE_FIRST } = await import("@/lib/chat-post-sale");
    const { data: greeting } = await supabaseAdmin
      .from("chat_messages")
      .insert({
        conversation_id: conv.id,
        role: "bot",
        content:
          known === "notified"
            ? POST_SALE_FIRST
            : chatGreeting(data.topic, attendantName, data.lead.name),
      })
      .select("id, role, content, created_at")
      .single();

    return {
      conversationId: conv.id,
      mode: conv.mode as "bot" | "human" | "human_ai",
      status: conv.status as "open" | "closed",
      attendantName,
      greeting,
    };
  });

// Visitor: fetch of new bot/admin messages since a timestamp. Also processes
// due simulated-attendant replies for this conversation.
export const pollChat = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => pollChatSchema.parse(input))
  .handler(async ({ data }) => {
    const { isChatEnabled } = await import("@/lib/chat-settings.server");
    if (!(await isChatEnabled())) return { status: "none" as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: conv } = await supabaseAdmin
      .from("chat_conversations")
      .select("id, mode, status, attendant_name")
      .eq("session_token", data.token)
      .maybeSingle();
    if (!conv) return { status: "none" as const };

    // Se uma resposta da atendente simulada já venceu, gera e grava agora.
    if (conv.mode === "human_ai" && conv.status === "open") {
      try {
        const { processDueSimulatedReply } = await import("@/lib/chat-human.server");
        await processDueSimulatedReply(conv);
      } catch (error) {
        console.error("pollChat simulated reply:", error);
      }
    }

    let query = supabaseAdmin
      .from("chat_messages")
      .select("id, role, content, created_at")
      .eq("conversation_id", conv.id)
      .in("role", ["bot", "admin"])
      .order("created_at", { ascending: true })
      .limit(100);
    if (data.after) query = query.gt("created_at", data.after);
    const { data: msgs, error } = await query;
    if (error) throw new Error(error.message);

    // Indicador de "digitando…": há resposta programada prestes a sair.
    let typing = false;
    if (conv.mode === "human_ai" && conv.status === "open") {
      const { data: pending } = await supabaseAdmin
        .from("chat_pending_replies")
        .select("due_at")
        .eq("conversation_id", conv.id)
        .is("processed_at", null)
        .order("due_at", { ascending: true })
        .limit(1);
      const dueAt = pending?.[0]?.due_at;
      if (dueAt) {
        typing = new Date(dueAt).getTime() - Date.now() <= 12_000;
      }
    }

    return {
      status: conv.status as "open" | "closed",
      mode: conv.mode as "bot" | "human" | "human_ai",
      attendantName: (conv.attendant_name as string | null) ?? null,
      typing,
      messages: msgs ?? [],
    };
  });

// Visitor: send a message while a human attendant (real or simulated) owns the conversation.
export const sendHumanMessage = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => humanMessageSchema.parse(input))
  .handler(async ({ data }) => {
    const { isChatEnabled } = await import("@/lib/chat-settings.server");
    if (!(await isChatEnabled())) {
      throw new Error("O atendimento online está temporariamente desativado.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: conv } = await supabaseAdmin
      .from("chat_conversations")
      .select("id, mode, status")
      .eq("session_token", data.token)
      .maybeSingle();
    if (!conv || conv.status !== "open") throw new Error("Conversa encerrada");
    if (conv.mode !== "human" && conv.mode !== "human_ai") {
      return { ok: false as const, reason: "bot_mode" as const };
    }

    const { error } = await supabaseAdmin
      .from("chat_messages")
      .insert({ conversation_id: conv.id, role: "visitor", content: data.content });
    if (error) throw new Error(error.message);
    await supabaseAdmin
      .from("chat_conversations")
      .update({ last_message_at: new Date().toISOString() })
      .eq("id", conv.id);

    // Atendente simulada: agenda uma resposta com atraso humano (15–45s).
    // Se já existir resposta pendente, substitui — a atendente lê tudo e responde uma vez.
    if (conv.mode === "human_ai") {
      await supabaseAdmin
        .from("chat_pending_replies")
        .delete()
        .eq("conversation_id", conv.id)
        .is("processed_at", null);
      const delaySec = 15 + Math.floor(Math.random() * 30);
      await supabaseAdmin.from("chat_pending_replies").insert({
        conversation_id: conv.id,
        kind: "reply",
        due_at: new Date(Date.now() + delaySec * 1000).toISOString(),
      });
    }

    return { ok: true as const };
  });
