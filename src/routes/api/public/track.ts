import { createFileRoute } from "@tanstack/react-router";

const STATUS_RANK: Record<string, number> = {
  visit: 1,
  product: 2,
  cart: 3,
  checkout_intent: 4,
  checkout: 5,
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

type GeoResult = {
  ip: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
};

async function lookupGeo(ip: string): Promise<GeoResult> {
  const empty: GeoResult = { ip, city: null, state: null, country: null, lat: null, lng: null };
  if (!ip || ip === "unknown" || ip.startsWith("127.") || ip === "::1") return empty;
  try {
    const r = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,regionName,city,lat,lon,query`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) return empty;
    const d = (await r.json()) as {
      status?: string;
      country?: string;
      regionName?: string;
      city?: string;
      lat?: number;
      lon?: number;
      query?: string;
    };
    if (d.status !== "success") return empty;
    return {
      ip: d.query ?? ip,
      city: d.city ?? null,
      state: d.regionName ?? null,
      country: d.country ?? null,
      lat: typeof d.lat === "number" ? d.lat : null,
      lng: typeof d.lon === "number" ? d.lon : null,
    };
  } catch {
    return empty;
  }
}

export const Route = createFileRoute("/api/public/track")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as {
            sessionId?: string;
            status?: string;
            productHandle?: string;
          };
          const sessionId = String(body.sessionId ?? "").slice(0, 80);
          const status = String(body.status ?? "visit");
          const productHandle = body.productHandle ? String(body.productHandle).slice(0, 200) : null;
          if (!sessionId || !(status in STATUS_RANK)) {
            return new Response(JSON.stringify({ ok: false }), {
              status: 400,
              headers: { "Content-Type": "application/json", ...CORS },
            });
          }

          const ip =
            request.headers.get("cf-connecting-ip") ??
            request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
            request.headers.get("x-real-ip") ??
            "unknown";

          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

          // Try to fetch existing session
          const { data: existing } = await supabaseAdmin
            .from("site_sessions")
            .select("id, status, ip, lat, lng")
            .eq("session_id", sessionId)
            .maybeSingle();

          if (existing) {
            const newRank = Math.max(STATUS_RANK[existing.status] ?? 1, STATUS_RANK[status]);
            const nextStatus =
              Object.keys(STATUS_RANK).find((k) => STATUS_RANK[k] === newRank) ?? existing.status;
            await supabaseAdmin
              .from("site_sessions")
              .update({
                status: nextStatus,
                last_seen_at: new Date().toISOString(),
                ...(productHandle ? { last_product: productHandle } : {}),
              })
              .eq("id", existing.id);
          } else {
            const geo = await lookupGeo(ip);
            await supabaseAdmin.from("site_sessions").insert({
              session_id: sessionId,
              ip: geo.ip ?? ip,
              city: geo.city,
              state: geo.state,
              country: geo.country,
              lat: geo.lat,
              lng: geo.lng,
              status,
              last_product: productHandle,
            });
          }

          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "Content-Type": "application/json", ...CORS },
          });
        } catch (err) {
          console.error("[track] error", err);
          return new Response(JSON.stringify({ ok: false }), {
            status: 500,
            headers: { "Content-Type": "application/json", ...CORS },
          });
        }
      },
    },
  },
});
