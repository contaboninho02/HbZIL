// Rastreio detalhado da jornada do visitante.
//
// Nunca lança, nunca bloqueia navegação, carrinho ou checkout.
// Envia sempre para o endpoint same-origin /api/public/hb-event —
// o segredo do checkout fica exclusivamente no servidor.

import {
  captureAttribution,
  getEffectiveAttribution,
  getTouchSnapshots,
  type Attribution,
} from "@/lib/attribution";
import { getSiteSessionId } from "@/lib/site-tracker";

const ENDPOINT = "/api/public/hb-event";

const VISITOR_KEY = "hb_visitor_id";
const VISITOR_COOKIE = "hb_visitor_id";
const VISITOR_TTL_DAYS = 365;

const JOURNEY_KEY = "hb_journey_id";
const JOURNEY_TS_KEY = "hb_journey_ts";
const JOURNEY_TTL_MS = 30 * 60 * 1000; // igual à sessão de 30 min

export type JourneyEventName =
  | "session_start"
  | "page_view"
  | "product_view"
  | "variant_change"
  | "add_to_cart"
  | "remove_from_cart"
  | "cart_view"
  | "begin_checkout"
  | "checkout_redirect"
  | "engagement"
  | "scroll_depth"
  | "heartbeat";

/* --------------------------- identificadores --------------------------- */

function uuid(): string {
  try {
    const c = crypto as unknown as { randomUUID?: () => string };
    if (typeof c.randomUUID === "function") return c.randomUUID();
  } catch {
    /* noop */
  }
  // Fallback RFC4122-like sem dados pessoais.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function readCookie(name: string): string | null {
  try {
    const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
    return match?.[1] ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string): void {
  try {
    const maxAge = VISITOR_TTL_DAYS * 24 * 60 * 60;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
  } catch {
    /* noop */
  }
}

/** UUID anônimo do visitante, espelhado em localStorage e cookie first-party. */
export function getVisitorId(): string {
  if (typeof window === "undefined") return "";
  let fromLS: string | null = null;
  try {
    fromLS = localStorage.getItem(VISITOR_KEY);
  } catch {
    /* noop */
  }
  const fromCookie = readCookie(VISITOR_COOKIE);

  if (fromLS && !fromCookie) writeCookie(VISITOR_COOKIE, fromLS);
  if (fromCookie && !fromLS) {
    try {
      localStorage.setItem(VISITOR_KEY, fromCookie);
    } catch {
      /* noop */
    }
  }

  const existing = fromLS ?? fromCookie;
  if (existing) return existing;

  const id = uuid();
  try {
    localStorage.setItem(VISITOR_KEY, id);
  } catch {
    /* noop */
  }
  writeCookie(VISITOR_COOKIE, id);
  return id;
}

function startNewJourney(): string {
  const id = uuid();
  try {
    localStorage.setItem(JOURNEY_KEY, id);
    localStorage.setItem(JOURNEY_TS_KEY, String(Date.now()));
  } catch {
    /* noop */
  }
  return id;
}

/** Jornada = entrada no site até o checkout. Expira com a sessão de 30 min. */
export function getJourneyId(): string {
  if (typeof window === "undefined") return "";
  try {
    const id = localStorage.getItem(JOURNEY_KEY);
    const ts = Number(localStorage.getItem(JOURNEY_TS_KEY) ?? 0);
    if (id && Date.now() - ts < JOURNEY_TTL_MS) {
      localStorage.setItem(JOURNEY_TS_KEY, String(Date.now()));
      return id;
    }
  } catch {
    /* noop */
  }
  return startNewJourney();
}

export function getIdentity(): {
  visitor_id: string;
  site_session_id: string;
  journey_id: string;
} {
  return {
    visitor_id: getVisitorId(),
    site_session_id: getSiteSessionId(),
    journey_id: getJourneyId(),
  };
}

function getDeviceType(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone|iPod|Opera Mini|IEMobile/i.test(ua)) return "mobile";
  return "desktop";
}

/* ------------------------------- payload ------------------------------- */

export type EventInput = {
  product?: {
    id?: string | null;
    handle?: string | null;
    variant_id?: string | null;
    price_cents?: number;
  };
  cart?: { items_count?: number; value_cents?: number };
  engagement?: { active_time_ms?: number; max_scroll_percent?: number };
  metadata?: Record<string, unknown>;
};

function buildPayload(name: JourneyEventName, input: EventInput = {}) {
  const identity = getIdentity();
  const attribution: Attribution = getEffectiveAttribution();
  return {
    schema_version: 1,
    event_id: uuid(),
    event_name: name,
    occurred_at: new Date().toISOString(),
    visitor_id: identity.visitor_id,
    site_session_id: identity.site_session_id,
    journey_id: identity.journey_id,
    checkout_session_id: null,
    page: {
      url: window.location.href.slice(0, 500),
      path: window.location.pathname.slice(0, 300),
      referrer: document.referrer ? document.referrer.slice(0, 500) : null,
    },
    product: {
      id: input.product?.id ?? null,
      handle: input.product?.handle ?? null,
      variant_id: input.product?.variant_id ?? null,
      price_cents: Math.round(input.product?.price_cents ?? 0),
    },
    cart: {
      items_count: Math.round(input.cart?.items_count ?? 0),
      value_cents: Math.round(input.cart?.value_cents ?? 0),
    },
    engagement: {
      active_time_ms: Math.round(input.engagement?.active_time_ms ?? 0),
      max_scroll_percent: Math.round(input.engagement?.max_scroll_percent ?? 0),
    },
    attribution,
    device: { type: getDeviceType(), city: null, state: null, country: null },
    metadata: input.metadata ?? {},
    touches: getTouchSnapshots(),
  };
}

function beacon(body: string): boolean {
  try {
    const nav = navigator as unknown as {
      sendBeacon?: (url: string, data?: BodyInit) => boolean;
    };
    if (typeof nav.sendBeacon !== "function") return false;
    return nav.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }));
  } catch {
    return false;
  }
}

async function post(body: string): Promise<void> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  });
  if (!res.ok) throw new Error(`hb-event ${res.status}`);
}

/** Envia um evento. Fire-and-forget: erros nunca chegam ao usuário. */
export function trackJourney(
  name: JourneyEventName,
  input: EventInput = {},
  opts: { beaconFirst?: boolean } = {},
): void {
  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify(buildPayload(name, input));
    if (opts.beaconFirst && beacon(body)) return;
    post(body).catch(() => {
      // Mesmo event_id é reenviado: o servidor deduplica.
      if (!beacon(body)) setTimeout(() => void post(body).catch(() => beacon(body)), 1500);
    });
  } catch {
    /* nunca quebrar a navegação */
  }
}

/** Versão que aguarda (curto) — usada antes de redirecionar ao checkout. */
export async function trackJourneyAndWait(
  name: JourneyEventName,
  input: EventInput = {},
): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify(buildPayload(name, input));
    await Promise.race([post(body), new Promise<void>((r) => setTimeout(r, 350))]);
  } catch {
    /* noop */
  }
}

/* ------------------- tempo ativo, scroll e heartbeat ------------------- */

let initialized = false;
let currentPath = "";
let activeMs = 0;
let lastTick = 0;
let visible = true;
let maxScroll = 0;
const scrollMarksSent = new Set<number>();
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

function accumulate() {
  const now = Date.now();
  if (visible && lastTick) activeMs += now - lastTick;
  lastTick = now;
}

function currentEngagement() {
  accumulate();
  return { active_time_ms: activeMs, max_scroll_percent: maxScroll };
}

function flushEngagement(opts: { beaconFirst?: boolean } = {}) {
  const engagement = currentEngagement();
  if (engagement.active_time_ms < 300 && engagement.max_scroll_percent === 0) return;
  trackJourney("engagement", { engagement, metadata: { path: currentPath } }, opts);
}

function resetPageMetrics() {
  activeMs = 0;
  lastTick = Date.now();
  maxScroll = 0;
  scrollMarksSent.clear();
}

function computeScrollPercent(): number {
  const doc = document.documentElement;
  const scrollable = doc.scrollHeight - window.innerHeight;
  if (scrollable <= 0) return 100;
  const pct = ((window.scrollY || doc.scrollTop || 0) / scrollable) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

function onScroll() {
  const pct = computeScrollPercent();
  if (pct > maxScroll) maxScroll = pct;
  for (const mark of [25, 50, 75, 100]) {
    if (maxScroll >= mark && !scrollMarksSent.has(mark)) {
      scrollMarksSent.add(mark);
      trackJourney("scroll_depth", {
        engagement: { active_time_ms: activeMs, max_scroll_percent: mark },
        metadata: { mark, path: currentPath },
      });
    }
  }
}

function onVisibility() {
  accumulate();
  if (document.visibilityState === "hidden") {
    visible = false;
    flushEngagement({ beaconFirst: true });
  } else {
    visible = true;
    lastTick = Date.now();
  }
}

function onPageHide() {
  visible = false;
  accumulate();
  flushEngagement({ beaconFirst: true });
}

/** Inicializa listeners globais (uma vez) e abre a sessão da jornada. */
export function initJourneyTracking(): void {
  if (typeof window === "undefined" || initialized) return;
  initialized = true;

  const state = captureAttribution();
  if (state.newCampaign) startNewJourney(); // nova campanha ⇒ nova jornada

  resetPageMetrics();
  visible = document.visibilityState !== "hidden";
  currentPath = window.location.pathname;

  trackJourney("session_start", {
    metadata: { landing_page: window.location.href.slice(0, 500) },
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onPageHide);

  heartbeatTimer = setInterval(() => {
    if (document.visibilityState !== "visible") return;
    accumulate();
    trackJourney("heartbeat", {
      engagement: { active_time_ms: activeMs, max_scroll_percent: maxScroll },
    });
  }, 30_000);
}

export function stopJourneyTracking(): void {
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  heartbeatTimer = null;
}

/** Deve ser chamado a cada mudança de rota (SPA). */
export function trackRouteChange(path: string, search?: string): void {
  if (typeof window === "undefined") return;
  const full = path + (search ?? "");
  if (full === currentPath + (search ?? "") && currentPath === path) {
    // mesma rota: só reavalia querystring (campanha pode ter mudado)
  }
  if (currentPath && currentPath !== path) {
    flushEngagement();
    resetPageMetrics();
  }
  currentPath = path;

  const state = captureAttribution();
  if (state.newCampaign) startNewJourney();

  trackJourney("page_view");
}
