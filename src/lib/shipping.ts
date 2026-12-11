// Regras determinísticas de frete por CEP — idênticas às do checkout.
// Ordem fixa de exibição: Correios (grátis, pré-selecionado), Jadlog, Loggi Express.

import { addBusinessDays, formatDeliveryDate } from "./deliveryDate";

export interface ShippingOption {
  id: "correios" | "jadlog" | "loggi";
  nome: string;
  diasUteis: number;
  preco: number; // 0 = grátis
  gratis: boolean;
  entrega: string; // "15 de janeiro"
}

const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Calcula as 3 opções de frete para um CEP (8 dígitos).
 * Retorna null se o CEP não tiver exatamente 8 dígitos.
 */
export function calcularFretes(
  cepRaw: string,
  from: Date = new Date(),
): ShippingOption[] | null {
  const digitos = cepRaw.replace(/\D/g, "");
  if (digitos.length !== 8) return null;

  const cep = parseInt(digitos, 10);
  const regiao = Math.floor(cep / 10000);

  const regras = [
    {
      id: "correios" as const,
      nome: "Correios",
      dias: 6 + (regiao % 5),
      preco: 0,
    },
    {
      id: "jadlog" as const,
      nome: "Jadlog",
      dias: 4 + (regiao % 3),
      preco: round2(22 + (regiao % 16) + ((cep % 89) + 10) / 100),
    },
    {
      id: "loggi" as const,
      nome: "Loggi Express",
      dias: 2 + (regiao % 3),
      preco: round2(38 + (regiao % 21) + (((cep * 7) % 89) + 10) / 100),
    },
  ];

  return regras.map((r) => ({
    id: r.id,
    nome: r.nome,
    diasUteis: r.dias,
    preco: r.preco,
    gratis: r.preco === 0,
    entrega: formatDeliveryDate(addBusinessDays(from, r.dias)),
  }));
}

export interface CepInfo {
  cidade: string;
  uf: string;
}

/** Consulta CEP no ViaCEP com fallback para BrasilAPI. */
export async function consultarCep(cepRaw: string): Promise<CepInfo | null> {
  const digitos = cepRaw.replace(/\D/g, "");
  if (digitos.length !== 8) return null;

  try {
    const r = await fetch(`https://viacep.com.br/ws/${digitos}/json/`);
    if (r.ok) {
      const j = await r.json();
      if (!j?.erro && j?.localidade) return { cidade: j.localidade, uf: j.uf };
    }
  } catch {
    /* tenta o fallback */
  }

  try {
    const r = await fetch(`https://brasilapi.com.br/api/cep/v1/${digitos}`);
    if (r.ok) {
      const j = await r.json();
      if (j?.city) return { cidade: j.city, uf: j.state };
    }
  } catch {
    /* CEP inválido ou serviços fora do ar */
  }

  return null;
}
