import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// NOTA: não existe endpoint público que diga se já há um admin. A existência
// do painel e do dono não pode ser confirmada por nenhuma chamada anônima.

// Authenticated: check if the current user has the admin role AND a
// 2FA-verified session (aal2). Without aal2 the panel stays locked.
export const getMyAdminRole = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (error) throw error;
    const isAdmin = !!data;
    const aal = (context.claims as { aal?: string } | null)?.aal ?? null;
    return { isAdmin, mfaVerified: aal === "aal2" };
  });


// Authenticated: if no admin exists yet, promote the current user. Otherwise reject.
export const claimAdminRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { count, error: countError } = await supabaseAdmin
      .from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");
    if (countError) throw countError;
    if ((count ?? 0) > 0) {
      return { ok: false as const, reason: "already_claimed" as const };
    }
    const { error: insertError } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: context.userId, role: "admin" });
    if (insertError) throw insertError;
    return { ok: true as const };
  });

// Admin (papel + 2FA verificado): alterna o modo da conversa e limpa qualquer
// resposta simulada pendente, para a atendente automática não falar por cima.
export const adminSetChatMode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        conversationId: z.string().uuid(),
        mode: z.enum(["bot", "human"]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const aal = (context.claims as { aal?: string } | null)?.aal ?? null;
    if (aal !== "aal2") throw new Error("MFA required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: role } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!role) throw new Error("Forbidden");

    await supabaseAdmin
      .from("chat_pending_replies")
      .delete()
      .eq("conversation_id", data.conversationId)
      .is("processed_at", null);
    const { error } = await supabaseAdmin
      .from("chat_conversations")
      .update({ mode: data.mode })
      .eq("id", data.conversationId);
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

// Público e silencioso: alarme da rota do painel. Nunca falha para o cliente
// e não revela nada na resposta. Dedupe de 5 min por IP+fase evita spam.
export const logPanelAccess = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        phase: z.enum(["visit", "login", "denied", "mfa"]),
        device: z.string().max(20).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    try {
      const { getRequestHeaders } = await import("@tanstack/react-start/server");
      const headers = getRequestHeaders();
      const ip =
        headers.get("cf-connecting-ip") ??
        headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
        headers.get("x-real-ip") ??
        "unknown";
      const ua = headers.get("user-agent");
      const { lookupGeo, detectDevice } = await import("@/lib/geo.server");
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const device = data.device ?? (ua ? detectDevice(ua) : null);

      const since = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { data: recent } = await supabaseAdmin
        .from("panel_access_log")
        .select("id")
        .eq("ip", ip)
        .eq("phase", data.phase)
        .gte("created_at", since)
        .limit(1);
      if (recent && recent.length > 0) return { ok: true as const };

      const geo = await lookupGeo(ip);
      await supabaseAdmin.from("panel_access_log").insert({
        ip: geo.ip ?? ip,
        city: geo.city,
        state: geo.state,
        country: geo.country,
        device,
        phase: data.phase,
        user_agent: ua ? ua.slice(0, 300) : null,
      });
    } catch (error) {
      console.error("logPanelAccess:", error);
    }
    return { ok: true as const };
  });

// Admin (papel + aal2): últimas 20 tentativas de acesso ao painel.
export const getPanelAccessLog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const aal = (context.claims as { aal?: string } | null)?.aal ?? null;
    if (aal !== "aal2") throw new Error("MFA required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: role } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!role) throw new Error("Forbidden");
    const { data, error } = await supabaseAdmin
      .from("panel_access_log")
      .select("id, ip, city, state, country, device, phase, created_at")
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) throw new Error(error.message);
    return { entries: data ?? [] };
  });
