// @ts-nocheck
import { beforeEach, describe, expect, mock, test } from "bun:test";
mock.module("./site-tracker", () => ({ track: () => {}, trackAndWait: async () => {} }));
mock.module("./journey-tracker", () => ({ getIdentity: () => ({}), trackJourney: () => {}, trackJourneyAndWait: async () => {} }));
mock.module("./attribution", () => ({ getEffectiveAttribution: () => ({ utm_source: "google" }) }));
const { buyNowDirect } = await import("./direct-checkout");
const { stashCheckoutItems } = await import("./checkoutUrl");
const { CHECKOUT_ORIGIN } = await import("./checkout-payload");
const store = new Map();
const item = { product: { node: { id: "gid://shopify/Product/123", title: "Bicicleta elétrica", handle: "bicicleta", images: { edges: [] }, variants: { edges: [] } } }, variantId: "gid://shopify/ProductVariant/456", variantTitle: "Azul", selectedOptions: [{ name: "Cor", value: "Azul" }], quantity: 2, price: { amount: "569.90", currencyCode: "BRL" } };

describe("entradas de compra para checkout limpo", () => {
  beforeEach(() => {
    store.clear();
    globalThis.sessionStorage = { setItem: (k, v) => store.set(k, v), getItem: (k) => store.get(k) ?? null, removeItem: (k) => store.delete(k) };
    globalThis.localStorage = { getItem: () => null };
    globalThis.window = { location: { href: "https://hoverboardbrasil.com.br/products/bicicleta?utm_campaign=natal", search: "?utm_campaign=natal&gbraid=gb" } };
    globalThis.document = { cookie: "_fbp=fb.1.teste" };
  });
  test("compra direta substitui payload antigo e navega sem query, mantendo variante e preço", async () => {
    sessionStorage.setItem("checkout_payload", '{"cart":"antigo"}');
    await buyNowDirect(item);
    expect(window.location.href).toBe("/checkout");
    const payload = JSON.parse(store.get("checkout_payload"));
    const cart = JSON.parse(decodeURIComponent(escape(atob(payload.cart))));
    expect(cart).toEqual([{ id: "456", variant_id: "456", quantity: 2, title: "Bicicleta elétrica - Azul", variant_title: "Azul", price: 569.9, image: "" }]);
    expect(payload).toMatchObject({ storeId: "6bfae24f-7714-44be-a42d-a580fddb62dd", embed: "1", external: "1", subtotal: "1139.8", total: "1139.8", utm_campaign: "natal", gbraid: "gb", fbp: "fb.1.teste" });
    expect(CHECKOUT_ORIGIN).toBe("https://checkoutpaguecomseguranca.netlify.app");
  });
  test("carrinho preserva os descontos e texto de promoção", () => {
    stashCheckoutItems([{ id: "123", quantity: 1, title: "Triciclo", price: 1000 }], { subtotal: 1000, discount: 100, discount_label: "Natal", total: 900 });
    expect(JSON.parse(store.get("checkout_payload"))).toMatchObject({ subtotal: "1000", discount: "100", discount_label: "Natal", total: "900" });
  });
});
