import { useEffect, useRef } from "react";

const BK_JS = "https://cdn.shopify.com/extensions/019eb2fd-8bea-719b-a6cd-b2db4bf0516d/bk-reviews-392/assets/bk-main-BZCGIIAB.js";
const BK_CSS = "https://cdn.shopify.com/extensions/019eb2fd-8bea-719b-a6cd-b2db4bf0516d/bk-reviews-392/assets/bk-index-DKXhG2SB.css";
const STORE_ID = "evubnd-kg.myshopify.com";
let cssReadyPromise: Promise<void> | null = null;

/** Extrai o ID numérico de um GID Shopify: gid://shopify/Product/12345 → "12345" */
export function shopifyNumericId(gid: string): string {
  const m = gid.match(/\/(\d+)(?:\?|$)/);
  return m ? m[1] : gid;
}

function ensureCss(): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (cssReadyPromise) return cssReadyPromise;

  cssReadyPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLLinkElement>(`link[href="${BK_CSS}"]`);
    const link = existing ?? document.createElement("link");

    if (link.sheet) {
      resolve();
      return;
    }

    link.addEventListener("load", () => resolve(), { once: true });
    link.addEventListener(
      "error",
      () => {
        cssReadyPromise = null;
        reject(new Error("Não foi possível carregar os estilos das avaliações."));
      },
      { once: true },
    );

    if (!existing) {
      link.rel = "stylesheet";
      link.href = BK_CSS;
      link.setAttribute("data-bk-reviews-css", "true");
      document.head.appendChild(link);
    }
  });

  return cssReadyPromise;
}

/**
 * Re-evaluate the BK module to (re)mount on the current #bk-reviews-root.
 * Cache-busts the URL so ESM evaluates again on every productId change.
 */
function injectModule(token: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof document === "undefined") return resolve();
    document.querySelectorAll("script[data-bk-reviews]").forEach((n) => n.remove());
    const s = document.createElement("script");
    s.type = "module";
    s.src = `${BK_JS}?t=${encodeURIComponent(token)}`;
    s.setAttribute("data-bk-reviews", "true");
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.head.appendChild(s);
  });
}

export function BKReviewsWidget({ productId }: { productId: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    // Limpa nós residuais de uma montagem anterior (fora do nosso host)
    const host = hostRef.current;
    document
      .querySelectorAll('[id^="bk-reviews-section"], [class*="bk-reviews"], [class*="bk-widget"]')
      .forEach((n) => {
        if (host && host.contains(n)) return;
        n.remove();
      });

    // Garante que o root está vazio para o widget repopular
    const root = host?.querySelector("#bk-reviews-root");
    if (root) root.innerHTML = "";

    // O widget só pode montar depois do CSS: isso impede o flash de estrelas
    // gigantes causado pelos SVGs sem dimensões durante o carregamento inicial.
    void ensureCss()
      .then(() => {
        if (!cancelled) return injectModule(productId);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      document.querySelectorAll("script[data-bk-reviews]").forEach((n) => n.remove());
      // Remove qualquer nó injetado pelo widget que possa ter vazado para fora do host
      document
        .querySelectorAll(
          '[id^="bk-reviews-section"], [class*="bk-reviews"], [class*="bk-widget"], [class*="bk-main"]'
        )
        .forEach((n) => {
          if (host && host.contains(n)) return;
          n.remove();
        });
    };
  }, [productId]);

  return (
    <div ref={hostRef} key={productId}>
      <div
        id="bk-reviews-root"
        data-product-id={productId}
        data-store-id={STORE_ID}
        data-store-platform="shopify"
        data-theme="default"
        data-store-locale="pt-BR"
      />
    </div>
  );
}
