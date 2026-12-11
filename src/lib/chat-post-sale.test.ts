// @ts-nocheck
import { describe, expect, test } from "bun:test";
import { isPaidStatus, normalizeContacts, postSaleReply, POST_SALE_FIRST } from "./chat-post-sale";

describe("pós-venda", () => {
  test("primeira resposta é a orientação fixa e não encerra", () => {
    expect(postSaleReply(0)).toEqual({ text: POST_SALE_FIRST, close: false });
  });
  test("segunda resposta ainda não encerra", () => {
    expect(postSaleReply(1).close).toBe(false);
  });
  test("terceira mensagem encerra a conversa", () => {
    expect(postSaleReply(2).close).toBe(true);
  });
  test("pedido pago conta, pendente não", () => {
    expect(isPaidStatus("Pago")).toBe(true);
    expect(isPaidStatus("Enviado")).toBe(true);
    expect(isPaidStatus("Aguardando pagamento")).toBe(false);
  });
  test("contatos normalizados", () => {
    expect(normalizeContacts(" A@B.com ", "(11) 98888-7777")).toEqual(["e:a@b.com", "p:11988887777"]);
  });
});
