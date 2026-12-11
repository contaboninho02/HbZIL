// Server-only geo/device helpers. Compartilhado entre endpoints de tracking
// e o alarme silencioso do painel. Sem segredos — só lookup público por IP.

export type GeoResult = {
  ip: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  lat: number | null;
  lng: number | null;
};

export async function lookupGeo(ip: string): Promise<GeoResult> {
  const empty: GeoResult = { ip, city: null, state: null, country: null, lat: null, lng: null };
  if (!ip || ip === "unknown" || ip.startsWith("127.") || ip === "::1") return empty;
  try {
    const r = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,regionName,city,lat,lon,query`,
      { signal: AbortSignal.timeout(3000) },
    );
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

export function detectDevice(userAgent: string): "mobile" | "tablet" | "desktop" {
  const ua = userAgent || "";
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone|iPod|Opera Mini|IEMobile/i.test(ua)) return "mobile";
  return "desktop";
}
