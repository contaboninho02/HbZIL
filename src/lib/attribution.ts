// Atribuição de campanha — snapshots atômicos e coerentes.
//
// Regras centrais:
// - Um snapshot é sempre gravado inteiro (nunca chave por chave), então nunca
//   existe gclid novo com utm_campaign antigo.
// - gclid, gbraid e wbraid são identificadores distintos e nunca se misturam.
// - Entrada direta não fabrica campanha.
// - Atribuição paga tem validade explícita (90 dias).
// - As chaves legadas `checkout_*` continuam existindo e são reescritas a
//   partir do snapshot, mantendo getStoredMarketingParams() funcionando.

export const ATTRIBUTION_FIELDS = [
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

export type AttributionField = (typeof ATTRIBUTION_FIELDS)[number];
export type Attribution = Record<AttributionField, string | null>;

export type TouchSnapshot = Attribution & {
  captured_at: string;
  expires_at: string | null;
};

const CLICK_IDS = ["gclid", "gbraid", "wbraid", "fbclid", "ttclid", "msclkid"] as const;

const FIRST_TOUCH_KEY = "hb_first_touch";
const SESSION_TOUCH_KEY = "hb_session_touch";
const LAST_NON_DIRECT_KEY = "hb_last_non_direct_touch";

const PAID_TTL_MS = 90 * 24 * 60 * 60 * 1000;

// Chaves legadas usadas por getStoredMarketingParams()/checkout.
const LEGACY_KEYS = [
  "gclid",
  "fbclid",
  "ttclid",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "src",
  "sck",
] as const;

function emptyAttribution(): Attribution {
  const out = {} as Attribution;
  for (const f of ATTRIBUTION_FIELDS) out[f] = null;
  return out;
}

function readLS(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLS(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* noop */
  }
}

function param(params: URLSearchParams, ...names: string[]): string | null {
  for (const n of names) {
    const v = params.get(n);
    if (v && v.trim()) return v.trim().slice(0, 300);
  }
  return null;
}

const NUMERIC = /^\d{5,}$/;

/** Lê a querystring atual e monta uma atribuição normalizada (sem inventar dados). */
export function readAttributionFromUrl(url?: string): Attribution {
  const attribution = emptyAttribution();
  if (typeof window === "undefined") return attribution;
  let params: URLSearchParams;
  try {
    params = new URL(url ?? window.location.href).searchParams;
  } catch {
    return attribution;
  }

  const utmCampaign = param(params, "utm_campaign");
  const campaignId =
    param(params, "campaign_id", "campaignid") ??
    (utmCampaign && NUMERIC.test(utmCampaign) ? utmCampaign : null);

  attribution.campaign_id = campaignId ? String(campaignId) : null;
  attribution.utm_source = param(params, "utm_source");
  attribution.utm_medium = param(params, "utm_medium");
  attribution.utm_campaign = utmCampaign; // preserva o original, sempre
  attribution.utm_content = param(params, "utm_content");
  attribution.utm_term = param(params, "utm_term");
  attribution.adgroup_id = param(params, "adgroup_id", "adgroupid");
  attribution.asset_group_id = param(params, "asset_group_id", "assetgroupid");
  attribution.creative_id = param(params, "creative_id", "creative");
  attribution.keyword = param(params, "keyword");
  attribution.matchtype = param(params, "matchtype");
  attribution.network = param(params, "network");
  attribution.ads_device = param(params, "ads_device", "device");
  attribution.placement = param(params, "placement");
  attribution.target_id = param(params, "target_id", "targetid");
  attribution.loc_physical_id = param(params, "loc_physical_id");
  attribution.loc_interest_id = param(params, "loc_interest_id");
  attribution.ad_type = param(params, "ad_type");
  // Identificadores de clique: cada um no seu próprio campo, sem fallback.
  attribution.gclid = param(params, "gclid");
  attribution.gbraid = param(params, "gbraid");
  attribution.wbraid = param(params, "wbraid");
  attribution.fbclid = param(params, "fbclid");
  attribution.ttclid = param(params, "ttclid");
  attribution.msclkid = param(params, "msclkid");
  attribution.src = param(params, "src");
  attribution.sck = param(params, "sck");

  attribution.landing_page = window.location.href.slice(0, 500);
  const referrer = document.referrer;
  attribution.original_referrer =
    referrer && !referrer.includes(window.location.hostname) ? referrer.slice(0, 500) : null;

  return attribution;
}

/** Existe alguma origem identificável? (entrada direta devolve false) */
export function hasIdentifiableSource(a: Attribution): boolean {
  if (CLICK_IDS.some((k) => a[k])) return true;
  if (a.campaign_id) return true;
  if (a.utm_source || a.utm_medium || a.utm_campaign) return true;
  if (a.src || a.sck) return true;
  return false;
}

function isPaid(a: Attribution): boolean {
  return CLICK_IDS.some((k) => a[k]) || !!a.campaign_id;
}

function readSnapshot(key: string): TouchSnapshot | null {
  const raw = readLS(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as TouchSnapshot;
    if (parsed.expires_at && Date.parse(parsed.expires_at) < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function toSnapshot(a: Attribution): TouchSnapshot {
  return {
    ...a,
    captured_at: new Date().toISOString(),
    expires_at: isPaid(a) ? new Date(Date.now() + PAID_TTL_MS).toISOString() : null,
  };
}

/** Diferente de zero: sinaliza campanha/clique diferente do snapshot atual. */
function isDifferentCampaign(prev: TouchSnapshot | null, next: Attribution): boolean {
  if (!prev) return true;
  for (const k of CLICK_IDS) {
    if (next[k] && next[k] !== prev[k]) return true;
  }
  if (next.campaign_id && next.campaign_id !== prev.campaign_id) return true;
  if (next.utm_campaign && next.utm_campaign !== prev.utm_campaign) return true;
  return false;
}

/** Reescreve as chaves legadas `checkout_*` inteiras, a partir de um snapshot. */
function syncLegacyKeys(a: Attribution, opts: { reset: boolean }): void {
  try {
    if (opts.reset) {
      for (const k of LEGACY_KEYS) localStorage.removeItem(`checkout_${k}`);
      localStorage.removeItem("checkout_original_referrer");
    }
    for (const k of LEGACY_KEYS) {
      const v = a[k as AttributionField];
      if (v) localStorage.setItem(`checkout_${k}`, v);
    }
    if (a.original_referrer) localStorage.setItem("checkout_original_referrer", a.original_referrer);
    if (a.landing_page) localStorage.setItem("checkout_page_url", a.landing_page);
  } catch {
    /* noop */
  }
}

export type AttributionState = {
  first: TouchSnapshot | null;
  session: TouchSnapshot | null;
  lastNonDirect: TouchSnapshot | null;
  /** true quando esta captura trocou a campanha (deve iniciar nova jornada) */
  newCampaign: boolean;
};

/**
 * Captura a origem da URL atual e atualiza os snapshots atômicos.
 * Seguro para chamar em cada mudança de querystring (SPA).
 */
export function captureAttribution(): AttributionState {
  const state: AttributionState = {
    first: readSnapshot(FIRST_TOUCH_KEY),
    session: readSnapshot(SESSION_TOUCH_KEY),
    lastNonDirect: readSnapshot(LAST_NON_DIRECT_KEY),
    newCampaign: false,
  };
  if (typeof window === "undefined") return state;

  const incoming = readAttributionFromUrl();
  const identifiable = hasIdentifiableSource(incoming);

  if (!identifiable) {
    // Entrada direta: nada é fabricado nem sobrescrito.
    return state;
  }

  const snapshot = toSnapshot(incoming);
  const changed = isDifferentCampaign(state.session, incoming);

  if (!state.first) {
    writeLS(FIRST_TOUCH_KEY, JSON.stringify(snapshot));
    state.first = snapshot;
  }

  if (changed || !state.session) {
    // Substituição do snapshot COMPLETO (nunca parcial).
    writeLS(SESSION_TOUCH_KEY, JSON.stringify(snapshot));
    state.session = snapshot;
    state.newCampaign = true;
    syncLegacyKeys(incoming, { reset: true });
  } else {
    syncLegacyKeys(incoming, { reset: false });
  }

  writeLS(LAST_NON_DIRECT_KEY, JSON.stringify(snapshot));
  state.lastNonDirect = snapshot;

  return state;
}

/** Atribuição efetiva do momento: jornada atual, senão último não-direto, senão primeiro. */
export function getEffectiveAttribution(): Attribution {
  if (typeof window === "undefined") return emptyAttribution();
  const snap =
    readSnapshot(SESSION_TOUCH_KEY) ??
    readSnapshot(LAST_NON_DIRECT_KEY) ??
    readSnapshot(FIRST_TOUCH_KEY);
  if (!snap) return emptyAttribution();
  const out = emptyAttribution();
  for (const f of ATTRIBUTION_FIELDS) out[f] = snap[f] ?? null;
  return out;
}

export function getTouchSnapshots(): {
  first_touch: TouchSnapshot | null;
  session_touch: TouchSnapshot | null;
  last_non_direct_touch: TouchSnapshot | null;
} {
  return {
    first_touch: readSnapshot(FIRST_TOUCH_KEY),
    session_touch: readSnapshot(SESSION_TOUCH_KEY),
    last_non_direct_touch: readSnapshot(LAST_NON_DIRECT_KEY),
  };
}

/** Somente campos preenchidos — usado para a URL do checkout. */
export function attributionQueryEntries(): Array<[string, string]> {
  const a = getEffectiveAttribution();
  const entries: Array<[string, string]> = [];
  for (const f of ATTRIBUTION_FIELDS) {
    const v = a[f];
    if (v) entries.push([f, v]);
  }
  return entries;
}
