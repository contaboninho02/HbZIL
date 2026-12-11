// Cálculo de data de entrega em dias úteis — regras idênticas às do checkout.
// Não considera feriados: conta como dia útil se getDay() != 0 (dom) e != 6 (sáb).

const MESES_PT = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

/** Soma `dias` dias úteis a partir de `from` (um dia por vez, pulando sáb/dom). */
export function addBusinessDays(from: Date, dias: number): Date {
  const d = new Date(from.getTime());
  let adicionados = 0;
  while (adicionados < dias) {
    d.setDate(d.getDate() + 1);
    const diaSemana = d.getDay();
    if (diaSemana !== 0 && diaSemana !== 6) adicionados++;
  }
  return d;
}

/** Formata a data no padrão "15 de janeiro". */
export function formatDeliveryDate(d: Date): string {
  return `${d.getDate()} de ${MESES_PT[d.getMonth()]}`;
}

/** Texto pronto para exibição: "Entrega até 15 de janeiro". */
export function deliveryText(diasUteis: number, from: Date = new Date()): string {
  return `Entrega até ${formatDeliveryDate(addBusinessDays(from, diasUteis))}`;
}
