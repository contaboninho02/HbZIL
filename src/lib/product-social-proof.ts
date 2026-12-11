// Gera prova social determinística a partir do handle do produto.
// Mesmo produto = mesmos números sempre (não muda a cada render),
// produtos diferentes = números diferentes (parece real).

function hash(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick(seed: number, min: number, max: number): number {
  return min + (seed % (max - min + 1));
}

export interface ProductSocialProof {
  rating: number;
  reviewCount: number;
  soldLabel: string | null;
  stockLeft: number | null;
  watchingNow: number | null;
}

export function getProductSocialProof(handle: string): ProductSocialProof {
  const h = hash(handle || "default");

  const ratingOptions = [4.6, 4.7, 4.8, 4.8, 4.9, 4.9, 5.0];
  const rating = ratingOptions[h % ratingOptions.length];
  // Nota: usar >>> (shift sem sinal) — >> pode gerar seed negativa e quebrar o pick
  const reviewCount = pick(h >>> 3, 180, 1680);

  // Escassez em ~2% dos produtos (bem poucos)
  const scarcityRoll = h % 100;
  const stockLeft = scarcityRoll < 2 ? pick(h >>> 15, 2, 9) : null;

  // "Pessoas de olho" em ~30% dos produtos, números baixos (2 a 6)
  const watchingRoll = (h >>> 9) % 100;
  const watchingNow = watchingRoll < 30 ? pick(h >>> 13, 2, 6) : null;

  // Vendidos removido conforme solicitado
  const soldLabel: string | null = null;

  return { rating, reviewCount, soldLabel, stockLeft, watchingNow };
}

export const TOTAL_HAPPY_CUSTOMERS_LABEL = "+12 mil clientes satisfeitos";
