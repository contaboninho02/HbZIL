import { useEffect, useState } from "react";
import { Loader2, MessageCircle, Zap, Gift, type LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { parseSeasonalCampaign, type SeasonalCampaign } from "@/lib/seasonal-campaign";

type SettingKey = "skip_cart" | "chat_enabled";

type SettingState = Record<SettingKey, boolean | null>;

const SETTING_COPY: Record<
  SettingKey,
  {
    icon: LucideIcon;
    title: string;
    description: string;
    note: string;
    onMessage: string;
    offMessage: string;
  }
> = {
  skip_cart: {
    icon: Zap,
    title: "Pular o carrinho",
    description:
      "Quando ativo, os botões de compra da loja levam o cliente direto para o checkout, sem passar pelo carrinho. Os eventos do Google Ads continuam sendo enviados normalmente.",
    note: "A mudança vale na hora para todos os visitantes do site.",
    onMessage: "Compra direta ativada: clientes vão direto ao checkout",
    offMessage: "Compra direta desativada: fluxo normal com carrinho",
  },
  chat_enabled: {
    icon: MessageCircle,
    title: "Chat do site",
    description:
      "Quando desativado, o ícone de atendimento some do site para todos os visitantes e novas mensagens pelo chat são bloqueadas.",
    note: "As conversas já registradas continuam disponíveis na aba Conversas.",
    onMessage: "Chat ativado no site",
    offMessage: "Chat desativado e ícone removido do site",
  },
};

function SettingCard({
  settingKey,
  value,
  saving,
  onToggle,
}: {
  settingKey: SettingKey;
  value: boolean | null;
  saving: boolean;
  onToggle: (key: SettingKey, next: boolean) => void;
}) {
  const copy = SETTING_COPY[settingKey];
  const Icon = copy.icon;
  const enabled = value === true;

  return (
    <div className="rounded-2xl border border-border bg-background/40 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-primary" />
            <h2 className="font-display text-base font-bold">{copy.title}</h2>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{copy.description}</p>
          <p className="mt-2 text-xs text-muted-foreground">{copy.note}</p>
        </div>
        <Switch
          checked={enabled}
          disabled={value === null || saving}
          onCheckedChange={(next) => onToggle(settingKey, next)}
          aria-label={`${enabled ? "Desativar" : "Ativar"} ${copy.title}`}
          className="mt-1 data-[state=checked]:bg-checkout-green"
        />
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs">
        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 font-bold uppercase tracking-wide ${
            enabled ? "bg-checkout-green/15 text-checkout-green" : "bg-muted text-muted-foreground"
          }`}
        >
          {value === null ? "Carregando…" : enabled ? "Ativo" : "Desativado"}
        </span>
      </div>
    </div>
  );
}

export default function StoreSettings() {
  const [values, setValues] = useState<SettingState>({
    skip_cart: null,
    chat_enabled: null,
  });
  const [saving, setSaving] = useState<SettingKey | null>(null);
  const [campaign, setCampaign] = useState<SeasonalCampaign | null>(null);
  const [savingCampaign, setSavingCampaign] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("store_settings")
        .select("key, value")
        .in("key", ["skip_cart", "chat_enabled", "seasonal_campaign"]);
      if (error) {
        console.error("StoreSettings load:", error);
        toast.error("Não foi possível carregar as configurações.");
        return;
      }
      const rows = new Map((data ?? []).map((row) => [row.key, row.value]));
      setCampaign(parseSeasonalCampaign(rows.get("seasonal_campaign")));
      setValues({
        skip_cart: rows.get("skip_cart") === true,
        chat_enabled: rows.has("chat_enabled") ? rows.get("chat_enabled") === true : true,
      });
    })();
  }, []);

  const toggle = async (key: SettingKey, next: boolean) => {
    setSaving(key);
    const { error } = await supabase
      .from("store_settings")
      .upsert({ key, value: next, updated_at: new Date().toISOString() });
    setSaving(null);
    if (error) {
      console.error("StoreSettings save:", error);
      toast.error("Não foi possível salvar. Tente novamente.");
      return;
    }
    setValues((prev) => ({ ...prev, [key]: next }));
    toast.success(next ? SETTING_COPY[key].onMessage : SETTING_COPY[key].offMessage);
  };

  const saveCampaign = async (next: SeasonalCampaign) => {
    if (savingCampaign) return;
    setSavingCampaign(true);
    try {
      const { error } = await supabase.from("store_settings").upsert({
        key: "seasonal_campaign", value: next, updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      setCampaign(next);
      toast.success(next.enabled ? "Campanha sazonal ativada" : "Campanha sazonal desativada");
    } catch {
      toast.error("Não foi possível salvar a campanha. Tente novamente.");
    } finally {
      setSavingCampaign(false);
    }
  };

  return (
    <div className="grid max-w-4xl gap-4">
      <div className="rounded-lg border border-border bg-background/40 p-5">
        <div className="flex items-start justify-between gap-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold"><Gift className="h-4 w-4 text-primary" />Campanha sazonal</h2>
          <Switch
            aria-label="Ativar campanha sazonal"
            checked={campaign?.enabled ?? false}
            disabled={!campaign || savingCampaign}
            onCheckedChange={(enabled) => { if (campaign) void saveCampaign({ ...campaign, enabled }); }}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label htmlFor="seasonal-theme" className="text-sm font-medium">Tema</label>
          <Select value={campaign?.theme ?? "black-friday"} disabled={!campaign || savingCampaign}
            onValueChange={(theme) => { if (campaign && (theme === "black-friday" || theme === "christmas")) void saveCampaign({ ...campaign, theme }); }}>
            <SelectTrigger id="seasonal-theme" className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="black-friday">Black Friday</SelectItem><SelectItem value="christmas">Natal</SelectItem></SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground">{!campaign ? "Carregando…" : savingCampaign ? "Salvando…" : campaign.enabled ? "Ativa" : "Desativada"}</span>
        </div>
      </div>
      <SettingCard
        settingKey="skip_cart"
        value={values.skip_cart}
        saving={saving === "skip_cart"}
        onToggle={(key, next) => void toggle(key, next)}
      />
      <SettingCard
        settingKey="chat_enabled"
        value={values.chat_enabled}
        saving={saving === "chat_enabled"}
        onToggle={(key, next) => void toggle(key, next)}
      />
    </div>
  );
}
