// @ts-nocheck
import { describe, expect, test } from "bun:test";
import { CHECKOUT_ORIGIN, CHECKOUT_STORE_ID, mergeCheckoutParameters, readCheckoutMessage } from "./checkout-payload";

describe("contrato do novo checkout embutido", () => {
  test("preserva base64, variantes, quantidade, descontos e totais sem recodificar", () => {
    const cart = "YWJj+/==";
    const params = mergeCheckoutParameters(JSON.stringify({ cart, variant_id: "55649441841444", quantity: 2, subtotal: 1000, discount: 100, discount_label: "Natal", total: 900, external: 1 }), "");
    expect(params.get("cart")).toBe(cart);
    expect(Object.fromEntries(params)).toMatchObject({ variant_id: "55649441841444", quantity: "2", subtotal: "1000", discount: "100", discount_label: "Natal", total: "900", external: "1", embed: "1", storeId: CHECKOUT_STORE_ID });
  });
  test("payload tem prioridade e links antigos completam parâmetros faltantes", () => {
    const params = mergeCheckoutParameters('{"cart":"original","gclid":"salvo"}', "?cart=antigo&gclid=antigo&gbraid=gb&wbraid=wb&utm_campaign=teste&storeId=outra&embed=0");
    expect(Object.fromEntries(params)).toMatchObject({ cart: "original", gclid: "salvo", gbraid: "gb", wbraid: "wb", utm_campaign: "teste", storeId: CHECKOUT_STORE_ID, embed: "1" });
  });
  test("payload inválido usa a URL e cookies completam atribuição", () => {
    const params = mergeCheckoutParameters("invalid", "?product_id=123&quantity=1", "_fbp=fb.1.123; _fbc=fb.1.456; _gcl_aw=GCL.123.googleclick");
    expect(Object.fromEntries(params)).toMatchObject({ product_id: "123", quantity: "1", fbp: "fb.1.123", fbc: "fb.1.456", gclid: "googleclick" });
  });
  test("cookies não substituem atribuição explícita", () => {
    expect(mergeCheckoutParameters('{"gclid":"novo","fbc":"novo"}', "", "_gcl_aw=GCL.1.velho; _fbc=velho").get("gclid")).toBe("novo");
    expect(mergeCheckoutParameters("[]", "?cart=legacy").get("cart")).toBe("legacy");
  });
  test("ignora origem estranha e janelas diferentes mesmo com a origem correta", () => {
    const frame = {};
    const paid = { type: "checkout:paid-inline", orderId: "teste" };
    expect(readCheckoutMessage("https://outro.com", frame, frame, paid)).toBeNull();
    expect(readCheckoutMessage(CHECKOUT_ORIGIN, {}, frame, paid)).toBeNull();
    expect(readCheckoutMessage(CHECKOUT_ORIGIN, frame, frame, paid)).toEqual(paid);
  });
  test("valida altura e reconhece somente os eventos documentados", () => {
    const frame = {};
    for (const height of [NaN, Infinity, -1, 0, "100"]) expect(readCheckoutMessage(CHECKOUT_ORIGIN, frame, frame, { type: "checkout:height", height })).toBeNull();
    expect(readCheckoutMessage(CHECKOUT_ORIGIN, frame, frame, { type: "checkout:height", height: 2100 })).toEqual({ type: "checkout:height", height: 2100 });
    for (const type of ["checkout:ready", "checkout:failed", "checkout:order-created"]) expect(readCheckoutMessage(CHECKOUT_ORIGIN, frame, frame, { type })).toEqual({ type });
    expect(readCheckoutMessage(CHECKOUT_ORIGIN, frame, frame, { type: "checkout:redirect" })).toBeNull();
  });
});
