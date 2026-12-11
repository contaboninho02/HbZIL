import { useRef, useEffect } from "react";
import { Check } from "lucide-react";

const VIDEO = {
  webm: "/videos/loja-fisica-loop.webm",
  mp4: "/videos/loja-fisica-loop.mp4",
  label: "Vídeo da loja física Hoverboard com produtos expostos e atendimento",
};



const BENEFITS = [
  "Atendimento especializado",
  "Produtos com garantia",
  "Envio para todo o Brasil",
  "Suporte pós-venda",
];

export function StoreSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Pausa fora da tela e retoma ao voltar. O loop é 100% nativo do player:
  // nenhum reinício manual — é isso que garante o loop infinito sem cortes.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = videoRef.current;
          if (!video) return;
            if (entry.isIntersecting) {
              video.play().catch(() => {
                // Autoplay pode ser bloqueado pelo navegador; nenhuma imagem de poster é usada.
              });
            } else {
              video.pause();
            }
          });
        },
        { threshold: 0.1 },
      );

    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <section className="container-site">
      <div className="grid items-center gap-6 overflow-hidden rounded-2xl border border-border bg-surface lg:grid-cols-2 lg:gap-10">
        <div
          ref={containerRef}
          className="relative aspect-video lg:aspect-auto lg:h-full lg:min-h-[320px]"
        >
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-label={VIDEO.label}
            role="img"
            className="absolute inset-0 block h-full w-full object-cover"
          >
            <source src={VIDEO.webm} type="video/webm" />
            <source src={VIDEO.mp4} type="video/mp4" />
          </video>
        </div>

        <div className="px-5 pb-6 sm:px-8 sm:pb-8 lg:py-10 lg:pl-0 lg:pr-10">
          <div className="mb-1 text-sm font-bold uppercase tracking-[0.2em] text-accent sm:text-base">
            Loja física e online
          </div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Conheça a Hoverboard
          </h2>
          <p className="mt-2 text-sm font-semibold text-muted-foreground sm:text-base">
            Somos especializados em hoverboards e triciclos elétricos, com
            atendimento dedicado, produtos selecionados e suporte para ajudar
            você a escolher o modelo ideal.
          </p>

          <ul className="mt-4 space-y-2.5 sm:mt-5">
            {BENEFITS.map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <Check className="h-4 w-4 text-primary" strokeWidth={3} />
                </span>
                <span className="text-sm font-semibold text-foreground sm:text-base">
                  {item}
                </span>
              </li>
            ))}
          </ul>

        </div>
      </div>
    </section>
  );
}
