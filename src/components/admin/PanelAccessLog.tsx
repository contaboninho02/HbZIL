import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Monitor, RefreshCw, ShieldCheck, Smartphone, Tablet } from "lucide-react";
import { getPanelAccessLog } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Entry {
  id: string;
  ip: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  device: string | null;
  phase: "visit" | "login" | "denied" | "mfa";
  created_at: string;
}

const PHASE_META: Record<Entry["phase"], { label: string; hint: string; className: string }> = {
  visit: {
    label: "Visita",
    hint: "alguém abriu o endereço do painel (viu só uma página 404)",
    className: "bg-muted text-muted-foreground",
  },
  login: {
    label: "Formulário revelado",
    hint: "descobriu o gesto secreto e viu a tela de login",
    className: "bg-amber-500/15 text-amber-600",
  },
  denied: {
    label: "Login sem permissão",
    hint: "entrou com uma conta válida, mas sem ser dono — foi expulso",
    className: "bg-red-500/15 text-red-600",
  },
  mfa: {
    label: "Senha correta",
    hint: "acertou a senha e foi barrado no 2FA — atenção máxima",
    className: "bg-red-600 text-white",
  },
};

function fmtDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

function DeviceIcon({ device }: { device: string | null }) {
  const cls = "h-4 w-4";
  if (device === "mobile") return <Smartphone className={cls} />;
  if (device === "tablet") return <Tablet className={cls} />;
  return <Monitor className={cls} />;
}

export default function PanelAccessLog() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const fetchLog = useServerFn(getPanelAccessLog);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchLog();
      setEntries((res.entries ?? []) as Entry[]);
    } catch {
      /* painel já garante permissão; falha aqui não quebra a tela */
    } finally {
      setLoading(false);
    }
  }, [fetchLog]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Tentativas de acesso ao painel
            </p>
            <p className="text-[11px] text-muted-foreground">
              Todo mundo que abrir o endereço secreto aparece aqui, com local e dispositivo.
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Atualizar
        </Button>
      </div>

      <div className="max-h-[520px] divide-y divide-border overflow-y-auto">
        {entries.length === 0 && !loading && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            Nenhuma tentativa registrada até agora.
          </p>
        )}
        {entries.map((e) => {
          const meta = PHASE_META[e.phase] ?? PHASE_META.visit;
          const where =
            [e.city, e.state, e.country].filter(Boolean).join(", ") || "Localização desconhecida";
          return (
            <div key={e.id} className="flex items-start gap-3 px-4 py-3">
              <span
                className={cn(
                  "mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
                  meta.className,
                )}
              >
                {meta.label}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{where}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <DeviceIcon device={e.device} />
                    {e.device ?? "—"}
                  </span>
                  <span aria-hidden>·</span>
                  <span className="font-mono">{e.ip ?? "ip n/d"}</span>
                  <span aria-hidden>·</span>
                  <span>{fmtDateTime(e.created_at)}</span>
                </p>
                <p className="mt-0.5 text-[11px] italic text-muted-foreground/80">{meta.hint}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
