// Configurações globais da loja (store_settings).
// Singleton no nível do módulo: leitura única + realtime, viva entre rotas.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_SEASONAL_CAMPAIGN, parseSeasonalCampaign, type SeasonalCampaign } from "./seasonal-campaign";

const FLAG_DEFAULTS = {
  skip_cart: false,
  chat_enabled: true,
} as const;

type StoreFlag = keyof typeof FLAG_DEFAULTS;
type Listener = () => void;

const states: Record<StoreFlag, { value: boolean }> = {
  skip_cart: { value: FLAG_DEFAULTS.skip_cart },
  chat_enabled: { value: FLAG_DEFAULTS.chat_enabled },
};

let started = false;
let loaded = false;
let seasonalCampaign = DEFAULT_SEASONAL_CAMPAIGN;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener());
}

async function refetch() {
  try {
    const { data, error } = await supabase
      .from("store_settings")
      .select("key, value")
      .in("key", [...Object.keys(FLAG_DEFAULTS), "seasonal_campaign"]);
    if (error) {
      console.error("store_settings:", error);
      return;
    }

    const rows = new Map((data ?? []).map((row) => [row.key, row.value]));
    seasonalCampaign = parseSeasonalCampaign(rows.get("seasonal_campaign"));
    for (const flag of Object.keys(FLAG_DEFAULTS) as StoreFlag[]) {
      const raw = rows.get(flag);
      states[flag].value = raw === undefined ? FLAG_DEFAULTS[flag] : raw === true;
    }
  } finally {
    loaded = true;
    emit();
  }
}

function start() {
  if (started) return;
  started = true;
  void refetch();
  supabase
    .channel("store-settings-live")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "store_settings" },
      () => void refetch(),
    )
    .subscribe();
}

function useStoreFlag(flag: StoreFlag, waitForLoad: boolean): boolean | null {
  const read = () => (waitForLoad && !loaded ? null : states[flag].value);
  const [value, setValue] = useState<boolean | null>(() => read());

  useEffect(() => {
    start();
    const listener = () => setValue(read());
    listeners.add(listener);
    listener();
    return () => {
      listeners.delete(listener);
    };
    // `flag` e `waitForLoad` são constantes em cada hook exportado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return value;
}

/** true = botões de compra pulam o carrinho e vão direto ao checkout. */
export function useSkipCart(): boolean {
  return useStoreFlag("skip_cart", false) === true;
}

/**
 * true = chat visível no site. Retorna null enquanto a configuração carrega,
 * para o ícone não piscar na tela quando estiver desativado.
 */
export function useChatEnabled(): boolean | null {
  return useStoreFlag("chat_enabled", true);
}

export function useSeasonalCampaign(): SeasonalCampaign {
  const [campaign, setCampaign] = useState(DEFAULT_SEASONAL_CAMPAIGN);
  useEffect(() => {
    start();
    const listener = () => setCampaign(seasonalCampaign);
    listeners.add(listener);
    listener();
    return () => { listeners.delete(listener); };
  }, []);
  return campaign;
}
