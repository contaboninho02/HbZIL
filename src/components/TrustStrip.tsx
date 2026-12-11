import { BadgeCheck, Truck, Lock, CreditCard } from "lucide-react";

const ITEMS = [
  { icon: BadgeCheck, label: "Loja Oficial" },
  { icon: Truck, label: "Envio para todo o Brasil" },
  { icon: Lock, label: "Compra Segura" },
  { icon: CreditCard, label: "Até 12x no Cartão" },
];

/**
 * Barra de avisos azul no topo absoluto do site (acima do header).
 * Desktop: fixo, itens distribuídos. Mobile: marquee infinito contínuo.
 */
export function TrustStrip() {
  return (
    <div className="relative overflow-hidden bg-navy text-white md:hidden">
      {/* Desktop: removido a pedido do cliente */}
      <div className="hidden">
        {ITEMS.map(({ icon: Icon, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            <span className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wider">
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Mobile: marquee infinito */}
      <div className="trust-marquee flex w-max py-1.5">
        {[0, 1].map((copy) => (
          <div key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center gap-4 pr-4">
            {ITEMS.map(({ icon: Icon, label }) => (
              <div key={label} className="flex shrink-0 items-center gap-1.5">
                <Icon className="h-3 w-3 shrink-0" strokeWidth={2.2} />
                <span className="whitespace-nowrap text-[10px] font-bold uppercase tracking-wider">
                  {label}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
