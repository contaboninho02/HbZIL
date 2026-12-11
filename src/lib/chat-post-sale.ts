// Regras puras do atendimento pós-venda (cliente que já comprou): respostas
// prontas, sem IA, para não consumir créditos.

export const POST_SALE_FIRST =
  "Seu pedido está confirmado! Pra acompanhar, é só ir em Rastreie seu pedido no rodapé do site, colocar seu e-mail e CPF, que lá aparecem todas as informações e o rastreio. Como estamos no período de fim de ano (Natal e Ano Novo), as transportadoras estão com volume muito alto e podem ocorrer alguns atrasos, mas seu pedido vai chegar certinho. Agradecemos a paciência! 💙";

export const POST_SALE_SECOND =
  "Todas as atualizações do seu pedido ficam na página Rastreie seu pedido, no rodapé do site, com seu e-mail e CPF. Nesse fim de ano as entregas estão mais lentas, mas fique tranquilo(a) que ele chega! 🙂";

export const POST_SALE_CLOSING =
  "Por aqui já te passei tudo o que tenho sobre o pedido. Acompanhe pela página Rastreie seu pedido no rodapé. Boas festas! 🎄";

/** Resposta pronta conforme quantas já foram enviadas nesta conversa. */
export function postSaleReply(alreadySent: number): { text: string; close: boolean } {
  if (alreadySent <= 0) return { text: POST_SALE_FIRST, close: false };
  if (alreadySent === 1) return { text: POST_SALE_SECOND, close: false };
  return { text: POST_SALE_CLOSING, close: true };
}

/** Pedido conta como "já comprou" quando pago, enviado ou entregue. */
export function isPaidStatus(status: string | null | undefined): boolean {
  if (!status) return false;
  const s = status.toLowerCase();
  if (/pendente|aguardando|cancel|recus|expir|pending/.test(s)) return false;
  return /pag|aprov|confirm|envi|entreg|separ|transit|despach|paid|shipped|delivered/.test(s);
}

export function normalizeContacts(email?: string | null, phone?: string | null): string[] {
  const out: string[] = [];
  const e = (email ?? "").trim().toLowerCase();
  if (e.includes("@")) out.push(`e:${e}`);
  const p = (phone ?? "").replace(/\D/g, "");
  if (p.length >= 10) out.push(`p:${p.slice(-11)}`);
  return out;
}
