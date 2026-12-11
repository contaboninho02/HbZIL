import { useEffect, useState } from "react";
import { Loader2, MapPin, Truck } from "lucide-react";
import { calcularFretes, consultarCep, type ShippingOption } from "@/lib/shipping";
import { formatBRL } from "@/lib/shopify";

const CEP_STORAGE_KEY = "hb_cep";

function maskCep(value: string): string {
  const d = value.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function ShippingSimulator() {
  const [cep, setCep] = useState("");
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [local, setLocal] = useState<{ cidade: string; uf: string } | null>(null);
  const [opcoes, setOpcoes] = useState<ShippingOption[] | null>(null);
  const [selecionada, setSelecionada] = useState<string>("correios");

  const calcular = async (cepValue: string) => {
    const digitos = cepValue.replace(/\D/g, "");
    if (digitos.length !== 8) {
      setErro("Digite um CEP válido com 8 números.");
      setOpcoes(null);
      setLocal(null);
      return;
    }
    setLoading(true);
    setErro(null);
    try {
      const info = await consultarCep(digitos);
      if (!info) {
        setErro("CEP não encontrado. Confira os números e tente novamente.");
        setOpcoes(null);
        setLocal(null);
        return;
      }
      setLocal(info);
      setOpcoes(calcularFretes(digitos));
      setSelecionada("correios"); // Correios sempre pré-selecionado
      try {
        localStorage.setItem(CEP_STORAGE_KEY, digitos);
      } catch {
        /* armazenamento indisponível */
      }
    } finally {
      setLoading(false);
    }
  };

  // Recalcula automaticamente com o último CEP informado.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CEP_STORAGE_KEY);
      if (saved && /^\d{8}$/.test(saved)) {
        setCep(maskCep(saved));
        void calcular(saved);
      }
    } catch {
      /* armazenamento indisponível */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="rounded-2xl border border-border/60 bg-surface p-4">
      <div className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Truck className="h-4 w-4 text-primary" />
        Calcular frete e prazo
      </div>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void calcular(cep);
        }}
      >
        <input
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="Digite seu CEP"
          value={cep}
          onChange={(e) => setCep(maskCep(e.target.value))}
          className="h-11 w-full min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-sm outline-none transition focus:border-primary"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Calcular"}
        </button>
      </form>

      {erro && <p className="mt-2 text-xs font-semibold text-red-600">{erro}</p>}

      {opcoes && (
        <div className="mt-3">
          {local && (
            <div className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                Entrega em{" "}
                <strong className="text-foreground">
                  {local.cidade} - {local.uf}
                </strong>
              </span>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-border bg-background">
            {opcoes.map((o, i) => (
              <label
                key={o.id}
                className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 transition ${
                  i > 0 ? "border-t border-border" : ""
                } ${selecionada === o.id ? "bg-primary/5" : "hover:bg-muted/40"}`}
              >
                <input
                  type="radio"
                  name="frete-produto"
                  checked={selecionada === o.id}
                  onChange={() => setSelecionada(o.id)}
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">
                    {o.nome}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Entrega até {o.entrega}
                  </span>
                </span>
                <span
                  className={`shrink-0 text-sm font-bold ${
                    o.gratis ? "text-brand-green" : "text-foreground"
                  }`}
                >
                  {o.gratis ? "Grátis" : formatBRL(o.preco)}
                </span>
              </label>
            ))}
          </div>

          <p className="mt-2 text-[11px] leading-snug text-muted-foreground">
            Prazo em dias úteis. O valor final do frete é confirmado no checkout.
          </p>
        </div>
      )}
    </div>
  );
}
