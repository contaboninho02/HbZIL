const DEFAULT_VARIANT_TITLE = "default title";

function isDefaultVariantTitle(value: string): boolean {
  return value.trim().toLocaleLowerCase() === DEFAULT_VARIANT_TITLE;
}

/** Retorna apenas opções reais da variante, como cor ou tamanho. */
export function getCheckoutVariantTitle(
  selectedOptions: Array<{ value: string }> | undefined,
  fallbackTitle: string | undefined,
): string {
  const optionValues = (selectedOptions ?? [])
    .map((option) => option.value.trim())
    .filter((value) => value.length > 0 && !isDefaultVariantTitle(value));

  if (optionValues.length > 0) return optionValues.join(" / ");

  const fallback = fallbackTitle?.trim() ?? "";
  return fallback && !isDefaultVariantTitle(fallback) ? fallback : "";
}

/** Protege também itens antigos que já tenham recebido o sufixo inválido. */
export function removeDefaultTitleSuffix(title: string): string {
  return title.replace(/\s*-\s*default\s+title\s*$/i, "").trim();
}