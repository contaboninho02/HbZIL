// @ts-nocheck
import { describe, expect, test } from "bun:test";
import { calcularParcelas } from "./installments";

describe("parcelamento compartilhado dos cards e da página do produto", () => {
  test("12x aplica os mesmos juros compostos de 2,99% ao mês sobre o preço cheio", () => {
    const last = calcularParcelas(1000).at(-1);
    expect(last).toEqual({
      n: 12,
      parcela: 118.68,
      total: 1424.1,
      semJuros: false,
    });
  });

  test("1x mantém o preço cheio sem juros e sem desconto Pix", () => {
    expect(calcularParcelas(1000)[0]).toEqual({
      n: 1,
      parcela: 1000,
      total: 1000,
      semJuros: true,
    });
  });
});