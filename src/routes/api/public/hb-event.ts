// Endpoint same-origin de eventos da jornada.
//
// O navegador NUNCA fala com o Supabase do checkout: envia para cá, e o
// servidor encaminha usando o segredo (JOURNEY_INGEST_SECRET), que existe
// apenas no backend. Falha do destino central nunca bloqueia o visitante.

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const STORE_ID = "6bfae24f-7714-44be-a42d-a580fddb62dd";
const CENTRAL_ENDPOINT =
  "https://uqctzifmxtdbplowythm.supabase.co/functions/v1/ingest-journey-event";
const CENTRAL_APIKEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVxY3R6aWZteHRkYnBsb3d5dGhtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMwNTQxMDcsImV4cCI6MjA3ODYzMDEwN30.V8AYuJCLR_fgTCOQxkk40tKNZXQMUbdpTQVaWNBIiDo";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const EVENT_NAMES = [
  "session_start",
  "page_view",
  "product_view",
  "variant_change",
  "add_to_cart",
  "remove_from_cart",
  "cart_view",
  "begin_checkout",
  "checkout_redirect",
  "engagement",
  "scroll_depth",
  "heartbeat",
] as const;

const ATTRIBUTION_FIELDS = [
  "campaign_id",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "adgroup_id",
  "asset_group_id",
  "creative_id",
  "keyword",
  "matchtype",
  "network",
  "ads_device",
  "placement",
  "target_id",
  "loc_physical_id",
  "loc_interest_id",
  "ad_type",
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
  "ttclid",
  "msclkid",
  "src",
  "sck",
  "landing_page",
  "original_referrer",
] as const;

const nullableText = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((v) => (v === null || v === undefined || v === "" ? null : String(v).slice(0, 500)));

const touchSchema = z.record(z.string(), z.unknown()).nullish();

const eventSchema = z.object({
  event_id: z.string().uuid(),
  event_name: z.enum(EVENT_NAMES),
  occurred_at: z.string().min(10).max(40).optional(),
  visitor_id: z.string().max(80).nullish(),
  site_session_id: z.string().max(80).nullish(),
  journey_id: z.string().max(80).nullish(),
  page: z
    .object({ url: nullableText, path: nullableText, referrer: nullableText })
    .partial()
    .optional(),
  product: z
    .object({
      id: nullableText,
      handle: nullableText,
      variant_id: nullableText,
      price_cents: z.coerce.number().int().min(0).max(100_000_000).optional(),
    })
    .partial()
    .optional(),
  cart: z
    .object({
      items_count: z.coerce.number().int().min(0).max(1000).optional(),
      value_cents: z.coerce.number().int().min(0).max(100_000_000).optional(),
    })
    .partial()
    .optional(),
  engagement: z
    .object({
      active_time_ms: z.coerce.number().int().min(0).max(86_400_000).optional(),
      max_scroll_percent: z.coerce.number().int().min(0).max(100).optional(),
    })
    .partial()
    .optional(),
  attribution: z.record(z.string(), z.unknown()).optional(),
  device: z
    .object({ type: z.enum(["mobile", "tablet", "desktop"]).optional() })
    .partial()
    .optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  touches: z
    .object({
      first_touch: touchSchema,
      session_touch: touchSchema,
      last_non_direct_touch: touchSchema,
    })
    .partial()
    .optional(),
});

/* ------------------------------- anti-PII ------------------------------- */

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.]{2,}/;
const CPF_RE = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/;
const PHONE_RE = /\b(?:\+?55)?\s?\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/;
const PII_PARAMS = ["email", "e-mail", "cpf", "phone", "telefone", "nome", "name", "document"];

function hasPii(value: string): boolean {
  return EMAIL_RE.test(value) || CPF_RE.test(value) || PHONE_RE.test(value);
}

/** Remove parâmetros sensíveis da URL antes de gravar/encaminhar. */
function sanitizeUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    for (const key of [...url.searchParams.keys()]) {
      if (PII_PARAMS.includes(key.toLowerCase())) url.searchParams.delete(key);
    }
    const out = url.toString();
    return hasPii(out) ? `${url.origin}${url.pathname}` : out;
  } catch {
    return hasPii(raw) ? null : raw.slice(0, 500);
  }
}

function cleanAttribution(input: Record<string, unknown> | undefined) {
  const out: Record<string, string | null> = {};
  for (const field of ATTRIBUTION_FIELDS) {
    const v = input?.[field];
    if (v === null || v === undefined || v === "") {
      out[field] = null;
      continue;
    }
    const text = String(v).slice(0, 500);
    out[field] = hasPii(text) ? null : text;
  }
  return out;
}

function cleanMetadata(input: Record<string, unknown> | undefined) {
  if (!input) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (PII_PARAMS.includes(k.toLowerCase())) continue;
    if (typeof v === "string") {
      if (hasPii(v)) continue;
      out[k] = v.slice(0, 300);
    } else if (typeof v === "number" || typeof v === "boolean" || v === null) {
      out[k] = v;
    }
  }
  return out;
}

/* ------------------------------ encaminhar ------------------------------ */

type ForwardResult = { ok: boolean; error?: string };

async function forwardToCheckout(payload: unknown): Promise<ForwardResult> {
  const secret = process.env["JOURNEY_INGEST_SECRET"];
  if (!secret) return { ok: false, error: "missing_secret" };
  try {
    const res = await fetch(CENTRAL_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: CENTRAL_APIKEY,
        "x-journey-secret": secret,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { ok: false, error: `central_${res.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message.slice(0, 200) : "fetch_error" };
  }
}

type Row = {
  event_id: string;
  event_name: string;
  occurred_at: string;
  visitor_id: string | null;
  site_session_id: string | null;
  journey_id: string | null;
  page_url: string | null;
  page_path: string | null;
  referrer: string | null;
  product_id: string | null;
  product_handle: string | null;
  variant_id: string | null;
  price_cents: number;
  cart_items_count: number;
  cart_value_cents: number;
  active_time_ms: number;
  max_scroll_percent: number;
  attribution: Record<string, string | null>;
  device: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  metadata: Record<string, unknown>;
};

function toCentralPayload(row: Row) {
  return {
    schema_version: 1,
    store_id: STORE_ID,
    event_id: row.event_id,
    event_name: row.event_name,
    occurred_at: row.occurred_at,
    visitor_id: row.visitor_id,
    site_session_id: row.site_session_id,
    journey_id: row.journey_id,
    checkout_session_id: null,
    page: { url: row.page_url, path: row.page_path, referrer: row.referrer },
    product: {
      id: row.product_id,
      handle: row.product_handle,
      variant_id: row.variant_id,
      price_cents: row.price_cents,
    },
    cart: { items_count: row.cart_items_count, value_cents: row.cart_value_cents },
    engagement: {
      active_time_ms: row.active_time_ms,
      max_scroll_percent: row.max_scroll_percent,
    },
    attribution: row.attribution,
    device: {
      type: row.device ?? "desktop",
      city: row.city,
      state: row.state,
      country: row.country,
    },
    metadata: row.metadata,
  };
}

/** Reenvio oportunista de eventos pendentes, reutilizando o mesmo event_id. */
/* eslint-disable @typescript-eslint/no-explicit-any */
async function flushPending(supabaseAdmin: { from: (table: string) => any }): Promise<void> {
  try {
    const { data } = await supabaseAdmin
      .from("site_event_log")
      .select("*")
      .neq("forward_status", "sent")
      .lt("forward_attempts", 6)
      .order("created_at", { ascending: true })
      .limit(10);
    for (const row of (data ?? []) as Array<Row & { id: string; forward_attempts: number }>) {
      const result = await forwardToCheckout(toCentralPayload(row));
      await supabaseAdmin
        .from("site_event_log")
        .update({
          forward_status: result.ok ? "sent" : "pending",
          forward_attempts: (row.forward_attempts ?? 0) + 1,
          forwarded_at: result.ok ? new Date().toISOString() : null,
          forward_error: result.ok ? null : (result.error ?? "unknown"),
        })
        .eq("id", row.id);
      if (!result.ok) break; // destino indisponível: não insiste agora
    }
  } catch {
    /* nunca propaga */
  }
}

export const Route = createFileRoute("/api/public/hb-event")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        const json = (h: Record<string, unknown>, status = 200) =>
          new Response(JSON.stringify(h), {
            status,
            headers: { "Content-Type": "application/json", ...CORS },
          });

        try {
          const parsed = eventSchema.safeParse(await request.json());
          if (!parsed.success) return json({ ok: false, error: "invalid_payload" }, 400);
          const body = parsed.data;

          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

          // Deduplicação por event_id.
          const { data: existing } = await supabaseAdmin
            .from("site_event_log")
            .select("id, forward_status")
            .eq("event_id", body.event_id)
            .maybeSingle();
          if (existing) {
            return json({ ok: true, deduplicated: true });
          }

          // Localização já resolvida pelo hb-ping — sem nova chamada de geo.
          let city: string | null = null;
          let state: string | null = null;
          let country: string | null = null;
          if (body.site_session_id) {
            const { data: session } = await supabaseAdmin
              .from("site_sessions")
              .select("id, city, state, country")
              .eq("session_id", body.site_session_id)
              .maybeSingle();
            if (session) {
              city = session.city;
              state = session.state;
              country = session.country;

              // Enriquecimento opcional da sessão (nada existente é alterado).
              const attribution = cleanAttribution(body.attribution);
              const patch: Record<string, unknown> = {};
              if (body.visitor_id) patch["visitor_id"] = body.visitor_id;
              if (body.journey_id) patch["journey_id"] = body.journey_id;
              for (const key of ["campaign_id", "gclid", "gbraid", "wbraid"] as const) {
                if (attribution[key]) patch[key] = attribution[key];
              }
              if (attribution["landing_page"]) patch["landing_page"] = attribution["landing_page"];
              if (attribution["original_referrer"])
                patch["original_referrer"] = attribution["original_referrer"];
              if (body.touches?.first_touch) patch["first_touch"] = body.touches.first_touch;
              if (body.touches?.session_touch) patch["session_touch"] = body.touches.session_touch;
              if (body.touches?.last_non_direct_touch)
                patch["last_non_direct_touch"] = body.touches.last_non_direct_touch;
              if (Object.keys(patch).length > 0) {
                await supabaseAdmin.from("site_sessions").update(patch as never).eq("id", session.id);
              }
            }
          }

          const row: Row = {
            event_id: body.event_id,
            event_name: body.event_name,
            occurred_at: body.occurred_at ?? new Date().toISOString(),
            visitor_id: body.visitor_id ?? null,
            site_session_id: body.site_session_id ?? null,
            journey_id: body.journey_id ?? null,
            page_url: sanitizeUrl(body.page?.url ?? null),
            page_path: body.page?.path ?? null,
            referrer: sanitizeUrl(body.page?.referrer ?? null),
            product_id: body.product?.id ?? null,
            product_handle: body.product?.handle ?? null,
            variant_id: body.product?.variant_id ?? null,
            price_cents: body.product?.price_cents ?? 0,
            cart_items_count: body.cart?.items_count ?? 0,
            cart_value_cents: body.cart?.value_cents ?? 0,
            active_time_ms: body.engagement?.active_time_ms ?? 0,
            max_scroll_percent: body.engagement?.max_scroll_percent ?? 0,
            attribution: cleanAttribution(body.attribution),
            device: body.device?.type ?? null,
            city,
            state,
            country,
            metadata: cleanMetadata(body.metadata),
          };

          const { error: insertError } = await supabaseAdmin
            .from("site_event_log")
            .insert({ ...row, forward_status: "pending" } as never);
          // 23505 = event_id já registrado (corrida) → deduplicado.
          if (insertError && insertError.code === "23505") {
            return json({ ok: true, deduplicated: true });
          }
          if (insertError) console.error("[hb-event] insert", insertError.message);

          const forwarded = await forwardToCheckout(toCentralPayload(row));
          await supabaseAdmin
            .from("site_event_log")
            .update({
              forward_status: forwarded.ok ? "sent" : "pending",
              forward_attempts: 1,
              forwarded_at: forwarded.ok ? new Date().toISOString() : null,
              forward_error: forwarded.ok ? null : (forwarded.error ?? "unknown"),
            })
            .eq("event_id", row.event_id);

          if (forwarded.ok) void flushPending(supabaseAdmin as unknown as { from: (table: string) => any });

          // O visitante nunca é bloqueado por falha do destino central.
          return json({ ok: true, forwarded: forwarded.ok });
        } catch (err) {
          console.error("[hb-event] error", err);
          return json({ ok: true, stored: false });
        }
      },
    },
  },
});
