import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  subscribeSessions,
  getSessionsSnapshot,
  type Session,
} from "@/lib/site-sessions-store";
import { Monitor, Smartphone, Tablet, Users, Eye, Package, ShoppingCart, CreditCard } from "lucide-react";

const COLORS: Record<string, string> = {
  visit: "#3b82f6",
  product: "#f97316",
  cart: "#22c55e",
  checkout_intent: "#a855f7",
  checkout: "#ef4444",
};

const LABELS: Record<string, string> = {
  visit: "Visitou o site",
  product: "Viu um produto",
  cart: "Adicionou ao carrinho",
  checkout_intent: "Indo para o checkout",
  checkout: "Checkout aberto",
};

function validPoint(s: Session) {
  return (
    typeof s.lat === "number" &&
    typeof s.lng === "number" &&
    !Number.isNaN(s.lat) &&
    !Number.isNaN(s.lng) &&
    (s.lat !== 0 || s.lng !== 0)
  );
}

function fmtTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "—";
  }
}

function fmtRelative(iso: string): string {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s atrás`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}min atrás`;
  const h = Math.floor(m / 60);
  return `${h}h atrás`;
}

function DeviceIcon({ device }: { device: string | null }) {
  const cls = "h-4 w-4";
  if (device === "mobile") return <Smartphone className={cls} />;
  if (device === "tablet") return <Tablet className={cls} />;
  return <Monitor className={cls} />;
}

export default function RealtimeMap() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | undefined>(undefined);
  const layerRef = useRef<L.LayerGroup | undefined>(undefined);
  const [sessions, setSessions] = useState<Session[]>(() => getSessionsSnapshot());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [, forceTick] = useState(0);

  // Init map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: true, scrollWheelZoom: true }).setView(
      [-14.23, -51.92],
      4,
    );
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 18,
    }).addTo(map);
    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);
    return () => {
      map.remove();
      mapRef.current = undefined;
      layerRef.current = undefined;
    };
  }, []);

  useEffect(() => {
    const unsub = subscribeSessions(setSessions);
    return unsub;
  }, []);

  // Refresh "x seconds ago" every 15s
  useEffect(() => {
    const t = setInterval(() => forceTick((n) => n + 1), 15_000);
    return () => clearInterval(t);
  }, []);

  // Redraw markers
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();
    sessions.filter(validPoint).forEach((s) => {
      const color = COLORS[s.status] ?? COLORS.visit;
      const isSelected = s.id === selectedId;
      const size = isSelected ? 22 : 16;
      const icon = L.divIcon({
        html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${color};box-shadow:0 0 0 4px ${color}33,0 0 12px ${color}88;border:2px solid #fff"></span>`,
        className: "",
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });
      const where = [s.city, s.state, s.country].filter(Boolean).join(" - ") || "Localização desconhecida";
      const deviceLabel = s.device ? s.device.charAt(0).toUpperCase() + s.device.slice(1) : "—";
      const popup = `
        <div style="font-family:system-ui;font-size:12px;line-height:1.5;min-width:180px">
          <strong style="color:${color}">${LABELS[s.status] ?? s.status}</strong><br/>
          📍 ${where}<br/>
          🕐 Entrou: ${fmtTime(s.created_at)}<br/>
          👁 Ativo: ${fmtRelative(s.last_seen_at)}<br/>
          💻 ${deviceLabel}
          ${s.last_product ? `<br/>🛒 <em>${s.last_product}</em>` : ""}
        </div>`;
      const marker = L.marker([s.lat as number, s.lng as number], { icon })
        .bindPopup(popup)
        .addTo(layer);
      marker.on("click", () => setSelectedId(s.id));
    });
  }, [sessions, selectedId]);

  const stats = useMemo(() => {
    const c = { visit: 0, product: 0, cart: 0, checkout_intent: 0, checkout: 0 };
    const dev = { mobile: 0, tablet: 0, desktop: 0, unknown: 0 };
    sessions.forEach((s) => {
      if (s.status in c) c[s.status as keyof typeof c] += 1;
      const d = s.device ?? "unknown";
      if (d in dev) dev[d as keyof typeof dev] += 1;
      else dev.unknown += 1;
    });
    // "ao vivo" = ativo nos últimos 2 min
    const cutoff = Date.now() - 2 * 60 * 1000;
    const live = sessions.filter((s) => new Date(s.last_seen_at).getTime() >= cutoff).length;
    return { c, dev, live };
  }, [sessions]);

  const sortedSessions = useMemo(
    () =>
      [...sessions].sort(
        (a, b) => new Date(b.last_seen_at).getTime() - new Date(a.last_seen_at).getTime(),
      ),
    [sessions],
  );

  const focusSession = (s: Session) => {
    setSelectedId(s.id);
    if (validPoint(s) && mapRef.current) {
      mapRef.current.flyTo([s.lat as number, s.lng as number], 10, { duration: 0.8 });
    }
  };

  return (
    <div className="space-y-4">
      {/* Top stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
        <StatCard icon={<Users className="h-4 w-4" />} label="Ao vivo (2min)" value={stats.live} color="text-emerald-600" pulse />
        <StatCard icon={<Users className="h-4 w-4" />} label="Sessões ativas" value={sessions.length} />
        <StatCard icon={<Eye className="h-4 w-4" />} label="Visitas" value={stats.c.visit} color="text-blue-600" />
        <StatCard icon={<Package className="h-4 w-4" />} label="Viram produto" value={stats.c.product} color="text-orange-600" />
        <StatCard icon={<ShoppingCart className="h-4 w-4" />} label="No carrinho" value={stats.c.cart} color="text-emerald-600" />
        <StatCard icon={<CreditCard className="h-4 w-4" />} label="Indo p/ checkout" value={stats.c.checkout_intent} color="text-purple-600" />
        <StatCard icon={<CreditCard className="h-4 w-4" />} label="Checkout aberto" value={stats.c.checkout} color="text-red-600" />
      </div>

      {/* Device breakdown */}
      <div className="grid grid-cols-3 gap-3">
        <DeviceCard icon={<Monitor className="h-5 w-5" />} label="Desktop" value={stats.dev.desktop} total={sessions.length} />
        <DeviceCard icon={<Smartphone className="h-5 w-5" />} label="Mobile" value={stats.dev.mobile} total={sessions.length} />
        <DeviceCard icon={<Tablet className="h-5 w-5" />} label="Tablet" value={stats.dev.tablet} total={sessions.length} />
      </div>

      {/* Map + list side-by-side on desktop */}
      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div
          ref={containerRef}
          className="h-[420px] w-full overflow-hidden rounded-lg border border-border"
        />

        <div className="flex h-[420px] flex-col overflow-hidden rounded-lg border border-border bg-white">
          <div className="border-b border-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Visitantes recentes ({sortedSessions.length})
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-border">
            {sortedSessions.length === 0 && (
              <div className="p-4 text-center text-xs text-muted-foreground">
                Nenhum visitante no momento
              </div>
            )}
            {sortedSessions.map((s) => {
              const color = COLORS[s.status] ?? COLORS.visit;
              const where = [s.city, s.state].filter(Boolean).join(", ") || "Localização —";
              return (
                <button
                  key={s.id}
                  onClick={() => focusSession(s)}
                  className={`w-full text-left px-3 py-2.5 hover:bg-muted/60 transition ${
                    selectedId === s.id ? "bg-muted" : ""
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className="mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: color, boxShadow: `0 0 0 3px ${color}33` }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color }}>
                        {LABELS[s.status] ?? s.status}
                      </div>
                      <div className="truncate text-xs text-foreground">{where}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <DeviceIcon device={s.device} />
                          {s.device ?? "—"}
                        </span>
                        <span>·</span>
                        <span>Entrou {fmtTime(s.created_at)}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Ativo {fmtRelative(s.last_seen_at)}
                        {s.last_product ? ` · ${s.last_product}` : ""}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color = "text-foreground",
  pulse = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color?: string;
  pulse?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border bg-white p-3">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
        {pulse && <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>}
        <span className={color}>{icon}</span>
        <span className="truncate">{label}</span>
      </div>
      <div className={`mt-1 text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}

function DeviceCard({
  icon,
  label,
  value,
  total,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  total: number;
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div className="rounded-lg border border-border bg-white p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          {icon}
          <span>{label}</span>
        </div>
        <span className="text-xs text-muted-foreground">{pct}%</span>
      </div>
      <div className="mt-1 text-xl font-bold">{value}</div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
