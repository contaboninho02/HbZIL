import { Mail, Clock, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
const pciLogo = { url: "/media/security/pci.png" };
const letsEncryptLogo = { url: "/media/security/lets-encrypt.png" };
const vtexLogo = { url: "/media/security/vtex.png" };
const correiosLogo = { url: "/media/shipping/correios-v2.png" };
const jadlogLogo = { url: "/media/shipping/jadlog-v2.png" };
const loggiLogo = { url: "/media/shipping/loggi-v2.png" };

const securityBadges = [
  { name: "PCI Certified", src: pciLogo.url },
  { name: "Let's Encrypt", src: letsEncryptLogo.url },
  { name: "VTEX", src: vtexLogo.url },
];

const shippingMethods = [
  { name: "Correios", src: correiosLogo.url },
  { name: "Jadlog", src: jadlogLogo.url },
  { name: "Loggi", src: loggiLogo.url },
];



export function Footer() {
  return (
    <footer className="relative border-t border-border bg-surface text-foreground lg:mt-4">

      <div className="container-site relative py-8 sm:py-16">
        {/* Newsletter */}
        <div className="mb-8 grid items-end gap-4 border-b border-border pb-8 sm:mb-14 sm:gap-8 sm:pb-12 lg:grid-cols-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              Newsletter
            </div>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Receba <span className="text-primary">lançamentos</span> em primeira mão
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Cupons exclusivos e novidades direto no seu email.
            </p>
          </div>
          <form className="flex w-full items-center gap-2 rounded-full border border-border bg-surface p-1.5 focus-within:border-primary/60">
            <input
              type="email"
              placeholder="seu@email.com"
              className="min-w-0 flex-1 bg-transparent px-4 text-sm text-foreground placeholder:text-muted-foreground outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90"
              aria-label="Inscrever"
            >
              Inscrever
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <div className="grid gap-10 lg:grid-cols-3">
          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-foreground">
              Atendimento
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary" />
                sac@hoverboardbrasil.com.br
              </li>
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 text-primary" />
                <div>
                  <div>Seg a Sex, 9h às 18h</div>
                  <div>Sábado, 12h às 16h</div>
                </div>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-foreground">
              Institucional
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li><Link to="/pages/$handle" params={{ handle: "politica-de-trocas-e-devolucoes" }} className="hover:text-primary">Trocas e devoluções</Link></li>
              <li><Link to="/pages/$handle" params={{ handle: "politica-de-privacidade" }} className="hover:text-primary">Política de privacidade</Link></li>
              <li><Link to="/meus-pedidos" className="hover:text-primary">Rastrear pedido</Link></li>
              <li><Link to="/pages/$handle" params={{ handle: "termos-de-uso" }} className="hover:text-primary">Termos de uso</Link></li>
              <li><Link to="/search" search={{ q: "" }} className="hover:text-primary">Buscar produtos</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-foreground">
              Formas de envio
            </h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {shippingMethods.map((m) => (
                <div
                  key={m.name}
                  className="flex h-9 w-16 items-center justify-center p-1 lg:h-11 lg:w-20"
                >
                  <img src={m.src} alt={m.name} className="max-h-full max-w-full object-contain" />
                </div>
              ))}
            </div>

            <h3 className="mt-6 font-display text-sm font-bold uppercase tracking-wider text-foreground">
              Segurança
            </h3>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {securityBadges.map((m) => (
                <div
                  key={m.name}
                  className="flex h-10 w-16 items-center justify-center p-1 lg:h-12 lg:w-20"
                >
                  <img src={m.src} alt={m.name} className="max-h-full max-w-full object-contain" />
                </div>
              ))}
            </div>
          </div>
        </div>


        <div className="mt-8 border-t border-border pt-6 text-center text-xs text-muted-foreground">
          <div>© {new Date().getFullYear()} Hoverboard Brasil. Todos os direitos reservados.</div>
        </div>
      </div>
    </footer>
  );
}
