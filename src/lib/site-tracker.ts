// Fire-and-forget visitor tracker. Never throws, never blocks UX.

const SESSION_KEY = "hb_sess_id";
const SESSION_TS_KEY = "hb_sess_ts";
const TTL_MS = 30 * 60 * 1000;
const ENDPOINT = "/api/public/hb-ping";

function getSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    const now = Date.now();
    const existingId = localStorage.getItem(SESSION_KEY);
    const existingTs = Number(localStorage.getItem(SESSION_TS_KEY) ?? 0);
    if (existingId && now - existingTs < TTL_MS) {
      localStorage.setItem(SESSION_TS_KEY, String(now));
      return existingId;
    }
    const id =
      (crypto as unknown as { randomUUID?: () => string }).randomUUID?.() ??
      Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(SESSION_KEY, id);
    localStorage.setItem(SESSION_TS_KEY, String(now));
    return id;
  } catch {
    return "";
  }
}

/** Mesma sessão do hb-ping (hb_sess_id, TTL de 30 min). Não altera o comportamento. */
export function getSiteSessionId(): string {
  return getSessionId();
}

export type TrackStatus = "visit" | "product" | "cart" | "checkout_intent" | "checkout";

function getDevice(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone|iPod|Opera Mini|IEMobile/i.test(ua)) return "mobile";
  return "desktop";
}

function beacon(payload: string): boolean {
  try {
    const nav = navigator as unknown as {
      sendBeacon?: (url: string, data?: BodyInit) => boolean;
    };
    if (typeof nav.sendBeacon !== "function") return false;
    return nav.sendBeacon(ENDPOINT, new Blob([payload], { type: "application/json" }));
  } catch {
    return false;
  }
}

async function send(payload: string): Promise<void> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  });
  if (!res.ok) throw new Error(`hb-ping ${res.status}`);
}

export function track(status: TrackStatus, productHandle?: string): void {
  if (typeof window === "undefined") return;
  const sessionId = getSessionId();
  if (!sessionId) return;
  const payload = JSON.stringify({ sessionId, status, productHandle, device: getDevice() });
  send(payload).catch(() => {
    // Fallback 1: beacon sobrevive a navegações/fechamento de aba.
    if (beacon(payload)) return;
    setTimeout(() => {
      send(payload).catch(() => {
        beacon(payload);
      });
    }, 1000);
  });
}


export async function trackAndWait(status: TrackStatus, productHandle?: string): Promise<void> {
  if (typeof window === "undefined") return;
  const sessionId = getSessionId();
  if (!sessionId) return;
  const payload = JSON.stringify({ sessionId, status, productHandle, device: getDevice() });
  try {
    await Promise.race([
      send(payload),
      new Promise<void>((resolve) => setTimeout(resolve, 400)),
    ]);
  } catch {
    /* noop */
  }
}
