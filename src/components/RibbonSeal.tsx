import { Link } from "@tanstack/react-router";
const faixaAsset = { url: "/media/faixa-surpresa-historia.png" };

/**
 * Faixa "Uma surpresa que vira história" — a arte já traz todo o conteúdo;
 * a área do botão fica clicável levando à comparação de modelos.
 */
export function RibbonSeal() {
  return (
    <section aria-label="Uma surpresa que vira história" className="w-full">
      <div className="container-site px-0 sm:px-6 lg:px-8 2xl:px-12">
        <Link
          to="/collections/$slug"
          params={{ slug: "6-5-polegadas" }}
          aria-label="Compare os modelos de hoverboard"
          className="block overflow-hidden bg-white sm:rounded-2xl"
        >
          <img
            src={faixaAsset.url}
            alt="Uma surpresa que vira história — compare os modelos"
            className="block h-auto w-full"
            loading="lazy"
          />
        </Link>
      </div>
    </section>
  );
}
