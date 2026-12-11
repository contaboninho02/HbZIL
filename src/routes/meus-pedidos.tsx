import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Package,
  MapPin,
  Truck,
  Loader2,
  Search,
  AlertCircle,
  PackageSearch,
  ExternalLink,
  Check,
  MessageCircle,
} from "lucide-react";
import { RouteErrorFallback } from "@/components/RouteErrorFallback";
import {
  DELIVERY_ALERT_LABEL,
  hasDeliveryAlert,
  readDeliveryAlert,
  type DeliveryAlert,
} from "@/lib/delivery-alert";

const LOOKUP_URL =
  "https://uqctzifmxtdbplowythm.supabase.co/functions/v1/lookup-customer-orders";
const LOOKUP_STORE_ID = "6bfae24f-7714-44be-a42d-a580fddb62dd";

export const Route = createFileRoute("/meus-pedidos")({
  head: () => ({
    meta: [
      { title: "Meus Pedidos - Hoverboard Brasil" },
      {
        name: "description",
        content:
          "Consulte seus pedidos com e-mail e CPF: status, itens, valores e código de rastreio dos Correios.",
      },
      { property: "og:title", content: "Meus Pedidos - Hoverboard Brasil" },
      {
        property: "og:description",
        content:
          "Consulte seus pedidos com e-mail e CPF: status, itens, valores e código de rastreio dos Correios.",
      },
    ],
  }),
  errorComponent: RouteErrorFallback,
  component: MeusPedidosPage,
});

type OrderItem = {
  nome: string;
  imagem?: string | null;
  quantidade: number;
  preco: number;
  variante?: string | null;
};

type OrderAddress = {
  rua?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  cep?: string;
};

type OrderTimelineItem = {
  chave: string;
  titulo: string;
  descricao?: string | null;
  estado: string;
  data?: string | null;
};

type Cliente = {
  primeiro_nome?: string;
  email_mascarado?: string | null;
  telefone_mascarado?: string | null;
};

type OrderCurrentStep = {
  chave: string;
  titulo: string;
  descricao?: string | null;
  data?: string | null;
};

type Order = {
  id_curto: string;
  data?: string;
  status?: string;
  metodo_pagamento?: string;
  itens?: OrderItem[];
  subtotal?: number;
  frete?: number;
  frete_nome?: string;
  frete_prazo?: string;
  desconto?: number;
  total?: number;
  endereco?: OrderAddress;
  tracking_code?: string | null;
  etapa_atual?: OrderCurrentStep | null;
  timeline?: OrderTimelineItem[];
  delivery_alert?: DeliveryAlert | null;
};

function maskCpf(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function isValidCpf(cpf: string): boolean {
  const d = cpf.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

function formatBRL(value?: number): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "-";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function formatDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(d);
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} às ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

function statusStyle(status?: string): { label: string; className: string } {
  const s = (status || "").toLowerCase();
  if (!s)
    return {
      label: "Desconhecido",
      className: "bg-gray-100 text-gray-700 border-gray-200",
    };
  if (/(cancel|estorn|reembols|devolvid|chargeback|expirad)/.test(s))
    return {
      label: status!,
      className: "bg-red-50 text-red-700 border-red-200",
    };
  if (/(enviado|entregue|transporte|shipped|delivered|despachado)/.test(s))
    return {
      label: status!,
      className: "bg-blue-50 text-blue-700 border-blue-200",
    };
  if (/(pago|aprovado|confirmado|paid|approved)/.test(s))
    return {
      label: status!,
      className: "bg-green-50 text-green-700 border-green-200",
    };
  if (/(pend|aguard)/.test(s))
    return {
      label: status!,
      className: "bg-amber-50 text-amber-700 border-amber-200",
    };
  return {
    label: status!,
    className: "bg-gray-100 text-gray-700 border-gray-200",
  };
}

function MeusPedidosPage() {
  const [email, setEmail] = useState("");
  const [cpf, setCpf] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [cliente, setCliente] = useState<Cliente | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const cpfDigits = cpf.replace(/\D/g, "");

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Informe um e-mail válido.");
      return;
    }
    if (!isValidCpf(cpfDigits)) {
      setError("Informe um CPF válido.");
      return;
    }

    setLoading(true);
    setError(null);
    setOrders(null);
    setCliente(null);

    try {
      const res = await fetch(LOOKUP_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          cpf: cpfDigits,
          storeId: LOOKUP_STORE_ID,
        }),
      });

      if (res.status === 429) {
        setError("Muitas tentativas. Aguarde alguns minutos e tente novamente.");
        setOrders(null);
        return;
      }
      if (res.status === 400) {
        setError("Verifique o e-mail e o CPF informados.");
        setOrders(null);
        return;
      }
      if (!res.ok) {
        setError("Não foi possível consultar agora. Tente novamente em instantes.");
        return;
      }

      const json = (await res.json()) as {
        cliente?: Cliente;
        orders?: Order[];
      };
      setCliente(json.cliente ?? null);
      setOrders(Array.isArray(json.orders) ? json.orders : []);
    } catch {
      setError("Falha na conexão. Verifique sua internet e tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent/10">
            <PackageSearch className="h-6 w-6 text-accent" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Meus pedidos
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Informe o e-mail e o CPF usados na compra para consultar seus pedidos.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-8 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground"
              >
                E-mail
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="h-11 w-full rounded-lg border border-border bg-surface px-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-accent/60 focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div>
              <label
                htmlFor="cpf"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted-foreground"
              >
                CPF
              </label>
              <input
                id="cpf"
                type="text"
                required
                inputMode="numeric"
                autoComplete="off"
                value={cpf}
                onChange={(e) => setCpf(maskCpf(e.target.value))}
                placeholder="000.000.000-00"
                className="h-11 w-full rounded-lg border border-border bg-surface px-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-accent/60 focus:ring-2 focus:ring-accent/30"
              />
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent text-sm font-bold text-accent-foreground transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Consultando...
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                Consultar pedidos
              </>
            )}
          </button>

          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            Seus dados são usados apenas para esta consulta e não ficam salvos
            no navegador.
          </p>
        </form>

        {orders && orders.length === 0 && !error && (
          <div className="mt-8 rounded-2xl border border-border bg-white px-6 py-10 text-center shadow-sm">
            <Package className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium text-foreground">
              Nenhum pedido encontrado com esses dados.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Confira o e-mail e o CPF usados na compra.
            </p>
          </div>
        )}

        {orders && orders.length > 0 && (
          <div className="mt-8 space-y-5">
            {cliente?.primeiro_nome ? (
              <div>
                <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground">
                  Olá, {cliente.primeiro_nome}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {[
                    cliente.email_mascarado,
                    cliente.telefone_mascarado,
                    `${orders.length} ${orders.length === 1 ? "pedido encontrado" : "pedidos encontrados"}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            ) : (
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                {orders.length} {orders.length === 1 ? "pedido encontrado" : "pedidos encontrados"}
              </h2>
            )}
            {orders.map((order) => (
              <OrderCard key={order.id_curto} order={order} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  const pending = hasDeliveryAlert(order.delivery_alert);
  const badge = pending
    ? {
        label: DELIVERY_ALERT_LABEL,
        className: "bg-amber-50 text-amber-700 border-amber-200",
      }
    : statusStyle(order.status);
  const etapa = order.etapa_atual;
  const etapaTitulo = pending ? DELIVERY_ALERT_LABEL : etapa?.titulo;
  const endereco = order.endereco;
  const hasAddress =
    endereco && (endereco.rua || endereco.cidade || endereco.cep);

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-5 py-4">
        <div>
          <div className="text-sm font-bold text-foreground">
            Pedido <span className="text-accent">#{order.id_curto}</span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            {order.data && <span>{formatDate(order.data)}</span>}
            {order.data && order.metodo_pagamento && <span>·</span>}
            {order.metodo_pagamento && <span>{order.metodo_pagamento}</span>}
          </div>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${badge.className}`}
        >
          {badge.label}
        </span>
      </header>

      <div className="divide-y divide-border px-5">
        {(order.itens ?? []).map((item, i) => (
          <div key={i} className="flex items-center gap-4 py-4">
            {item.imagem ? (
              <img
                src={item.imagem}
                alt={item.nome}
                loading="lazy"
                className="h-16 w-16 shrink-0 rounded-lg border border-border object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-border bg-surface">
                <Package className="h-6 w-6 text-muted-foreground" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-foreground">
                {item.nome}
              </div>
              {item.variante && (
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {item.variante}
                </div>
              )}
              <div className="mt-0.5 text-xs text-muted-foreground">
                Quantidade: {item.quantidade}
              </div>
            </div>
            <div className="shrink-0 text-sm font-bold text-foreground">
              {formatBRL(item.preco)}
            </div>
          </div>
        ))}
      </div>

      {etapaTitulo && (
        <div className="border-t border-border px-5 py-4">
          <div className="text-sm font-semibold text-foreground">
            Etapa atual: {etapaTitulo}
            {etapa?.data && (
              <span className="font-normal text-muted-foreground">
                {" "}
                — atualizado em {formatShortDate(etapa?.data)}
              </span>
            )}
          </div>
          {etapa?.descricao && (
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {etapa?.descricao}
            </p>
          )}
        </div>
      )}

      {order.delivery_alert && <DeliveryAlertCard alert={order.delivery_alert} />}

      {order.timeline && order.timeline.length > 0 && (
        <OrderTimeline items={order.timeline} />
      )}

      <div className="space-y-1.5 border-t border-border px-5 py-4 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>Subtotal</span>
          <span>{formatBRL(order.subtotal)}</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>
            Frete
            {order.frete_nome && (
              <span className="text-xs">
                {" "}
                ({order.frete_nome}
                {order.frete_prazo ? ` — ${order.frete_prazo}` : ""})
              </span>
            )}
          </span>
          <span>
            {order.frete === 0 ? "Grátis" : formatBRL(order.frete)}
          </span>
        </div>
        {(order.desconto ?? 0) > 0 && (
          <div className="flex justify-between text-emerald-600">
            <span>Desconto</span>
            <span>-{formatBRL(order.desconto)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-border pt-2 text-base font-extrabold text-foreground">
          <span>Total</span>
          <span>{formatBRL(order.total)}</span>
        </div>
      </div>

      <div className="space-y-3 border-t border-border bg-surface px-5 py-4">
        {hasAddress && (
          <div className="flex items-start gap-2.5 text-sm">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Endereço de entrega
              </div>
              <div className="mt-1 text-foreground">
                {[endereco!.rua, endereco!.numero]
                  .filter(Boolean)
                  .join(", ")}
                {endereco!.complemento ? ` - ${endereco!.complemento}` : ""}
              </div>
              <div className="text-muted-foreground">
                {[
                  endereco!.bairro,
                  [endereco!.cidade, endereco!.estado]
                    .filter(Boolean)
                    .join("/"),
                  endereco!.cep,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>
          </div>
        )}
        <div className="flex items-start gap-2.5 text-sm">
          <Truck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Código de rastreio
            </div>
            {order.tracking_code ? (
              <a
                href={`https://www.linkcorreios.com.br/?id=${encodeURIComponent(order.tracking_code)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 font-semibold text-accent hover:underline"
              >
                {order.tracking_code}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <div className="mt-1 text-muted-foreground">
                Código de rastreio disponível após o despacho.
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function DeliveryAlertCard({ alert }: { alert: DeliveryAlert }) {
  const info = readDeliveryAlert(alert);
  if (!info) return null;

  return (
    <div className="border-t border-border px-5 py-4">
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-amber-900">{info.title}</div>
            <p className="mt-1 text-xs leading-relaxed text-amber-800">
              {info.message}
              {info.fileUrl && (
                <>
                  {" "}
                  Para corrigir a pendência cadastral,{" "}
                  <a
                    href={info.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={info.fileName ?? true}
                    className="font-bold underline underline-offset-2 hover:text-amber-900"
                  >
                    clique aqui para corrigir
                  </a>
                  .
                </>
              )}
            </p>
            {(info.carrier || info.trackingCode) && (
              <p className="mt-1 text-xs text-amber-800">
                {[info.carrier, info.trackingCode].filter(Boolean).join(" · ")}
              </p>
            )}
            {info.whatsappUrl && (
              <>
                {(info.whatsappName || info.whatsappPhone) && (
                  <p className="mt-2 text-xs font-semibold text-amber-900">
                    {[info.whatsappName, info.whatsappPhone]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                <a
                  href={info.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-checkout-green px-4 py-3 text-sm font-extrabold text-white transition-colors hover:bg-checkout-green-hover sm:w-auto"
                >
                  <MessageCircle className="h-4 w-4" />
                  Falar com a transportadora
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </>
            )}
            {info.trackingUrl && (
              <a
                href={info.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400 bg-white px-4 py-3 text-sm font-bold text-amber-900 transition-colors hover:bg-amber-100 sm:w-auto"
              >
                <Truck className="h-4 w-4" />
                Acessar rastreio da transportadora
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function OrderTimeline({ items }: { items: OrderTimelineItem[] }) {
  return (
    <div className="border-t border-border px-5 py-4">
      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
        Status do pedido
      </div>
      <ol className="mt-4">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          const isDone = item.estado === "concluido";
          const isCurrent = item.estado === "atual";
          return (
            <li key={item.chave || i} className="relative flex gap-3">
              {!isLast && (
                <span
                  aria-hidden
                  className={`absolute left-[9px] top-5 h-full w-0.5 ${
                    isDone ? "bg-green-200" : "bg-gray-200"
                  }`}
                />
              )}
              <span className="relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                {isDone ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-green-100">
                    <Check className="h-3 w-3 text-green-600" strokeWidth={3} />
                  </span>
                ) : isCurrent ? (
                  <span className="relative flex h-5 w-5 items-center justify-center">
                    <span className="absolute inline-flex h-3.5 w-3.5 animate-ping rounded-full bg-accent opacity-60" />
                    <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-accent" />
                  </span>
                ) : (
                  <span className="h-3 w-3 rounded-full bg-gray-200" />
                )}
              </span>
              <div className={isLast ? "pb-1" : "pb-5"}>
                <div
                  className={`text-sm ${
                    isCurrent
                      ? "font-bold text-foreground"
                      : isDone
                        ? "font-medium text-muted-foreground"
                        : "font-medium text-muted-foreground/60"
                  }`}
                >
                  {item.titulo}
                </div>
                {isDone && item.data && (
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {formatDateTime(item.data)}
                  </div>
                )}
                {isCurrent && item.descricao && (
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.descricao}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
