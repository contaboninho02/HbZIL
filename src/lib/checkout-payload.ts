// Shared contract for the embedded checkout. No browser APIs at module scope.
export const CHECKOUT_ORIGIN = "https://checkoutpaguecomseguranca.netlify.app";
export const CHECKOUT_STORE_ID = "6bfae24f-7714-44be-a42d-a580fddb62dd";
export const CHECKOUT_PAYLOAD_KEY = "checkout_payload";
export const CHECKOUT_TRACKING_KEYS = [
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
  "gclid", "gbraid", "wbraid", "fbclid", "ttclid", "src", "sck", "fbp", "fbc",
] as const;

export function mergeCheckoutParameters(raw: string | null, search: string, cookies = ""): URLSearchParams {
  let data: Record<string, unknown> = {};
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) data = parsed as Record<string, unknown>;
  } catch { /* Old or invalid payload: use the URL. */ }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(data)) {
    if ((typeof value === "string" && value !== "") || typeof value === "number" || typeof value === "boolean") {
      params.set(key, String(value));
    }
  }
  new URLSearchParams(search).forEach((value, key) => {
    if (value && !params.has(key)) params.set(key, value);
  });
  const readCookie = (name: string) => {
    const entry = cookies.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
    if (!entry) return "";
    try { return decodeURIComponent(entry.slice(name.length + 1)); } catch { return ""; }
  };
  if (!params.has("fbp") && readCookie("_fbp")) params.set("fbp", readCookie("_fbp"));
  if (!params.has("fbc") && readCookie("_fbc")) params.set("fbc", readCookie("_fbc"));
  if (!params.has("gclid")) {
    const gclid = readCookie("_gcl_aw").split(".").slice(2).join(".");
    if (gclid) params.set("gclid", gclid);
  }
  params.set("embed", "1");
  params.set("storeId", CHECKOUT_STORE_ID);
  return params;
}

export type CheckoutMessage =
  | { type: "checkout:ready" | "checkout:failed" }
  | { type: "checkout:height"; height: number }
  | { type: "checkout:order-created" | "checkout:paid-inline"; orderId?: string; paymentMethod?: string; total?: number };

export function readCheckoutMessage(origin: string, source: unknown, frameWindow: unknown, data: unknown): CheckoutMessage | null {
  if (origin !== CHECKOUT_ORIGIN || !frameWindow || source !== frameWindow || !data || typeof data !== "object") return null;
  const message = data as Record<string, unknown>;
  const type = message["type"];
  if (type === "checkout:ready" || type === "checkout:failed") return { type };
  if (type === "checkout:height") {
    const height = message["height"];
    return typeof height === "number" && Number.isFinite(height) && height > 0 && height <= 50000 ? { type, height } : null;
  }
  if (type === "checkout:order-created" || type === "checkout:paid-inline") {
    return {
      type,
      ...(typeof message["orderId"] === "string" ? { orderId: message["orderId"] } : {}),
      ...(typeof message["paymentMethod"] === "string" ? { paymentMethod: message["paymentMethod"] } : {}),
      ...(typeof message["total"] === "number" && Number.isFinite(message["total"]) ? { total: message["total"] } : {}),
    };
  }
  return null;
}
