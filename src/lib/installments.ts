// Simulador de parcelas no cartão — juros compostos de 2,99% a.m., idêntico ao checkout.
// Base de cálculo: total do pedido SEM o desconto PIX de 10%.

export const TAXA_MENSAL = 0.0299;
export const MAX_PARCELAS = 12;

export interface InstallmentOption {
  n: number;
  parcela: number; // valor de cada parcela (2 casas)
  total: number; // total pago no cartão (2 casas)
  semJuros: boolean;
}

const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Gera as opções de 1x a 12x para o total do pedido.
 * 1x -> sem juros; 2x..12x -> total * (1 + 0.0299) ^ n
 */
export function calcularParcelas(totalPedido: number): InstallmentOption[] {
  const base = round2(totalPedido);
  const opcoes: InstallmentOption[] = [];
  for (let n = 1; n <= MAX_PARCELAS; n++) {
    const totalComJuros = n === 1 ? base : base * Math.pow(1 + TAXA_MENSAL, n);
    opcoes.push({
      n,
      parcela: round2(totalComJuros / n),
      total: round2(totalComJuros),
      semJuros: n === 1,
    });
  }
  return opcoes;
}

/** Taxa efetiva total da parcela n, em % (ex.: 2x -> 6,08%). */
export function taxaEfetiva(n: number): number {
  return (Math.pow(1 + TAXA_MENSAL, n) - 1) * 100;
}

/** "1x de R$ X sem juros" | "Nx de R$ Y (total: R$ Z)" */
export function installmentLabel(
  o: InstallmentOption,
  fmt: (v: number) => string,
): string {
  return o.semJuros
    ? `${o.n}x de ${fmt(o.parcela)} sem juros`
    : `${o.n}x de ${fmt(o.parcela)} (total: ${fmt(o.total)})`;
}
