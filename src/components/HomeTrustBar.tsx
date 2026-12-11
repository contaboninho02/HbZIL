import { useEffect, useState } from "react";
import { Store, Headphones, Truck, ShieldCheck } from "lucide-react";

const ITEMS = [
  { icon: Store, title: "Loja física e online", desc: "Segurança em todas as compras." },
  { icon: Headphones, title: "Atendimento especializado", desc: "Tire suas dúvidas com nossa equipe." },
  { icon: Truck, title: "Enviamos para todo o Brasil", desc: "Mais diversão onde você estiver." },
  { icon: ShieldCheck, title: "Compra segura", desc: "Seus dados protegidos." },
];

// No mobile mostramos 2 itens por vez, alternando entre os pares.
const PAIRS = [
  [ITEMS[0], ITEMS[1]],
  [ITEMS[2], ITEMS[3]],
];

/**
 * Faixa de confiança azul-marinho, logo abaixo do hero.
 * Mobile: 2 itens por vez, alternando com fade. Desktop: quatro colunas.
 */
export function HomeTrustBar() {
  const [pair, setPair] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPair((p) => (p + 1) % PAIRS.length);
    }, 3500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section aria-label="Vantagens da loja" className="bg-[#0A1F44] text-white">
      <div className="container-site">
        {/* Mobile: 2 por vez com troca suave */}
        <div className="relative h-14 lg:hidden">
          {PAIRS.map((items, i) => (
            <div
              key={i}
              aria-hidden={i !== pair}
              className={`absolute inset-0 grid grid-cols-2 items-center justify-items-center gap-3 transition-opacity duration-700 ${
                i === pair ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              {items.map(({ icon: Icon, title }) => (
                <div key={title} className="flex w-full items-center justify-center gap-2.5 text-center">
                  <Icon className="h-6 w-6 shrink-0 text-white" strokeWidth={1.7} />
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold leading-tight">{title}</div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Desktop: quatro colunas */}
        <div className="hidden lg:grid lg:grid-cols-4 lg:divide-x lg:divide-white/15 lg:py-4">
          {ITEMS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-center gap-2.5 lg:justify-center lg:px-4">
              <Icon className="h-7 w-7 shrink-0 text-white" strokeWidth={1.7} />
              <div className="min-w-0">
                <div className="text-sm font-extrabold leading-tight">{title}</div>
                <div className="truncate text-xs text-white/70">{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
