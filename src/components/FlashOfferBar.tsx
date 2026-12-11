import { useEffect, useState } from "react";

const FOUR_DAYS_MS = 4 * 24 * 60 * 60 * 1000;
const EPOCH = Date.UTC(2026, 5, 12, 0, 0, 0);

interface FlashOfferBarProps {
  compact?: boolean;
  banner?: boolean;
  inverted?: boolean;
  /** Apenas o frizo azul "Oferta Relâmpago", sem timer (usado no mobile acima do hero). */
  stripOnly?: boolean;
  /** Troca o texto do frizo (padrão: "Oferta Relâmpago"). */
  label?: string;
  /** Exibe os raios ⚡ ao redor do texto (padrão: true). */
  showIcon?: boolean;
  /** Alinhamento do texto no stripOnly (padrão: "center"). */
  align?: "left" | "center";
  /** Bordas arredondadas no stripOnly (padrão: false). */
  rounded?: boolean;
}

export function FlashOfferBar({ compact = false, banner = false, inverted = false, stripOnly = false, label = "Oferta Relâmpago", showIcon = true, align = "center", rounded = false }: FlashOfferBarProps) {
  // Começa nulo para SSR e primeira pintura do cliente renderizarem o mesmo
  // placeholder ("--"), evitando erro de hidratação no contador.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (stripOnly) return; // frizo não tem timer: não inicia o relógio
    setNow(Date.now());
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, [stripOnly]);

  if (stripOnly) {
    return (
      <div className={`w-full bg-primary text-primary-foreground ${rounded ? "sm:rounded-xl" : ""}`}>
        <div className="px-4 py-3 sm:px-6 sm:py-4">
          <h2 className={`font-display text-base font-black uppercase tracking-[0.4em] text-primary-foreground sm:text-lg sm:tracking-[0.5em] ${align === "left" ? "sm:text-left" : "flex items-center justify-center gap-2"}`}>
            {showIcon && align !== "left" && (
              <span className="animate-lightning inline-block" aria-label="raio">
                ⚡
              </span>
            )}
            {label}
            {showIcon && align !== "left" && (
              <span className="animate-lightning inline-block" aria-label="raio">
                ⚡
              </span>
            )}
          </h2>
        </div>
      </div>
    );
  }

  const elapsed = now === null ? 0 : ((now - EPOCH) % FOUR_DAYS_MS + FOUR_DAYS_MS) % FOUR_DAYS_MS;
  const diff = FOUR_DAYS_MS - elapsed;

  const days = now === null ? "--" : String(Math.floor(diff / (1000 * 60 * 60 * 24))).padStart(2, "0");
  const hours = now === null ? "--" : String(Math.floor((diff / (1000 * 60 * 60)) % 24)).padStart(2, "0");
  const mins = now === null ? "--" : String(Math.floor((diff / (1000 * 60)) % 60)).padStart(2, "0");
  const secs = now === null ? "--" : String(Math.floor((diff / 1000) % 60)).padStart(2, "0");

  if (banner) {
    return (
      <div className="flex items-center justify-between gap-4 border-y border-primary/20 bg-primary/[0.04] px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="animate-lightning text-base leading-none text-primary" aria-label="raio">⚡</span>
          <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-primary">
            Oferta Relâmpago
          </span>
        </div>
        <div className="flex items-center gap-2">
          <StripUnit value={days} label="d" />
          <StripDivider />
          <StripUnit value={hours} label="h" />
          <StripDivider />
          <StripUnit value={mins} label="m" />
          <StripDivider />
          <StripUnit value={secs} label="s" highlight />
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <div className={`inline-flex items-center gap-3 rounded-full px-4 py-2 sm:gap-4 sm:px-5 sm:py-2.5 ${inverted ? "border border-white/30 bg-white/10" : "border border-primary/20 bg-primary/5 shadow-neon-blue"}`}>
        <span className={`animate-lightning text-lg leading-none sm:text-xl ${inverted ? "text-white" : "text-primary"}`} aria-label="raio">
          ⚡
        </span>
        <div className="flex flex-col items-center leading-none">
          <span className={`text-[9px] font-black uppercase tracking-[0.25em] ${inverted ? "text-white" : "text-primary"}`}>
            Oferta Relâmpago
          </span>
          <div className="mt-1 flex items-start gap-1 sm:gap-2">
            <CompactUnit value={days} label="Dias" inverted={inverted} />
            <CompactDivider inverted={inverted} />
            <CompactUnit value={hours} label="Horas" inverted={inverted} />
            <CompactDivider inverted={inverted} />
            <CompactUnit value={mins} label="Min" inverted={inverted} />
            <CompactDivider inverted={inverted} />
            <CompactUnit value={secs} label="Seg" highlight inverted={inverted} />
          </div>
        </div>
        <span className={`animate-lightning text-lg leading-none sm:text-xl ${inverted ? "text-white" : "text-primary"}`} aria-label="raio">
          ⚡
        </span>
      </div>
    );
  }


  return (
    <section className="w-full">
      {/* Frizo azul ponta a ponta no mobile, oculto no desktop */}
      <div className="mx-auto max-w-6xl sm:hidden sm:px-4">
        <div className="w-full bg-primary text-primary-foreground">
          <div className="px-4 py-3 sm:px-6 sm:py-4">
            <h2 className="font-display text-base font-black uppercase tracking-[0.4em] text-primary-foreground flex items-center justify-center gap-2 sm:gap-3 sm:text-lg sm:tracking-[0.5em]">
              <span className="animate-lightning inline-block" aria-label="raio">
                ⚡
              </span>
              Oferta Relâmpago
              <span className="animate-lightning inline-block" aria-label="raio">
                ⚡
              </span>
            </h2>
          </div>
        </div>
      </div>

      {/* Título no desktop, sem frizo azul */}
      <div className="mx-auto hidden max-w-6xl px-4 pt-4 sm:block sm:px-6 sm:pt-6">
        <h2 className="font-display text-base font-black uppercase tracking-[0.4em] text-slate-800 flex items-center justify-center gap-2 sm:gap-3 sm:text-3xl sm:tracking-[0.5em]">
          <span className="animate-lightning inline-block" aria-label="raio">
            ⚡
          </span>
          Oferta Relâmpago
          <span className="animate-lightning inline-block" aria-label="raio">
            ⚡
          </span>
        </h2>
      </div>

      {/* Countdown Timer */}
      <div className="container-site flex flex-col items-center py-4 sm:py-6">
        <div className="flex items-start gap-2 sm:gap-6">
          <Unit value={days} label="Dias" />
          <Divider />
          <Unit value={hours} label="Horas" />
          <Divider />
          <Unit value={mins} label="Minutos" />
          <Divider />
          <Unit value={secs} label="Segundos" highlight />
        </div>
      </div>
    </section>
  );
}

// Renderiza cada dígito em um span próprio: assim só o dígito que mudou
// ganha a animação de flip, em vez dos dois dígitos virarem juntos.
function FlipDigits({ value, className }: { value: string; className?: string }) {
  return (
    <span className="inline-flex">
      {value.split("").map((ch, i) => (
        <span key={`${i}:${ch}`} className={`${className ?? ""} animate-cell-flip`}>
          {ch}
        </span>
      ))}
    </span>
  );
}

function CompactDivider({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className={`mt-0.5 text-lg font-thin sm:mt-1 sm:text-xl ${inverted ? "text-white/60" : "text-muted-foreground/30"}`}>
      :
    </span>
  );
}

function CompactUnit({
  value,
  label,
  highlight = false,
  inverted = false,
}: {
  value: string;
  label: string;
  highlight?: boolean;
  inverted?: boolean;
}) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-baseline">
        <FlipDigits
          value={value}
          className={`text-xl font-extralight tracking-tighter tabular-nums sm:text-2xl ${
            highlight
              ? inverted ? "font-bold text-white" : "font-bold text-primary"
              : inverted ? "text-white" : "text-foreground"
          }`}
        />
      </div>
      <span
        className={`mt-0.5 whitespace-nowrap text-[7px] font-bold uppercase tracking-[0.1em] sm:text-[8px] ${
          highlight
            ? inverted ? "text-white/80" : "text-primary/60"
            : inverted ? "text-white/80" : "text-muted-foreground"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

function Divider() {
  return (
    <span className="mt-1 text-2xl font-thin text-muted-foreground/30 sm:mt-2 sm:text-3xl">
      :
    </span>
  );
}

function Unit({
  value,
  label,
  highlight = false,
}: {
  value: string;
  label: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex items-baseline">
        <FlipDigits
          value={value}
          className={`text-4xl font-extralight tracking-tighter tabular-nums sm:text-5xl ${
            highlight ? "font-bold text-primary" : "text-foreground sm:text-slate-700"
          }`}
        />
      </div>
      <span
        className={`mt-1 whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.15em] sm:text-[8px] sm:tracking-[0.2em] ${
          highlight ? "text-primary/60" : "text-muted-foreground"
        }`}
      >
        {label}
      </span>
    </div>
  );
}

function StripDivider() {
  return <span className="text-sm font-thin text-primary/30">:</span>;
}

function StripUnit({ value, label, highlight = false }: { value: string; label: string; highlight?: boolean }) {
  return (
    <span className="flex items-baseline gap-0.5">
      <FlipDigits
        value={value}
        className={`text-sm font-bold tabular-nums ${highlight ? "text-primary" : "text-slate-700"}`}
      />
    </span>
  );
}
