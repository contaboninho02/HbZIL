import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
const faviconAsset = { url: "/favicon.ico" };
import { Header } from "@/components/Header";
import { TrustStrip } from "@/components/TrustStrip";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { useCartSync } from "@/hooks/useCartSync";
import { CopyProtection } from "@/components/CopyProtection";
import { PromoPopup } from "@/components/PromoPopup";
import { captureMarketingParams } from "@/lib/external-checkout";
import { track } from "@/lib/site-tracker";
import { Toaster } from "sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-black text-primary ">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          O endereço que você buscou não existe ou foi movido.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground glow-brand hover:brightness-110"
          >
            Voltar à home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  const normalizedError = error instanceof Error ? error : new Error(String(error));
  console.error(normalizedError);
  const router = useRouter();
  useEffect(() => {
    console.error("tanstack_root_error_component", normalizedError);
  }, [normalizedError]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado. Tente recarregar ou voltar à home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:brightness-110"
          >
            Tentar novamente
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-surface"
          >
            Ir para a home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "google-site-verification", content: "x2UNGFWxO5ndK21c2gerpFfGLlE1MJi5feRaCLvAObs" },
      { title: "Hoverboard Brasil - Mobilidade Elétrica" },
      {
        name: "description",
        content:
          "Hoverboards 6,5\", 8,5\" Offroad e 10\" com Bluetooth, LEDs e garantia de 1 ano. Diversão segura para toda família, com envio para todo o Brasil.",
      },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: "Hoverboard Brasil - Mobilidade Elétrica" },
      {
        property: "og:description",
        content:
          "Hoverboards certificados, garantia de 1 ano e envio para todo Brasil. Diversão segura para toda família.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Hoverboard Brasil - Mobilidade Elétrica" },
      { name: "description", content: "Hoverboards elétricos de alta qualidade, com entrega rápida, garantia e suporte especializado, compre com segurança." },
      { property: "og:description", content: "Hoverboards elétricos de alta qualidade, com entrega rápida, garantia e suporte especializado, compre com segurança." },
      { name: "twitter:description", content: "Hoverboards elétricos de alta qualidade, com entrega rápida, garantia e suporte especializado, compre com segurança." },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/x-icon", href: faviconAsset.url },
      { rel: "shortcut icon", type: "image/x-icon", href: faviconAsset.url },
      { rel: "apple-touch-icon", href: faviconAsset.url },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap",
      },
    ],
    scripts: [
      {
        src: "https://www.googletagmanager.com/gtag/js?id=AW-18482022115",
        async: true,
      },
      {
        type: "text/javascript",
        children: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'AW-18482022115');`,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AppShell />
    </QueryClientProvider>
  );
}

function AppShell() {
  useCartSync();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isSecretPanel = pathname.startsWith("/x7k9m2q8v5n1");
  // /checkout é só o iframe de pagamento: sem header, footer, menu ou widgets.
  const isCheckout = pathname === "/checkout";

  useEffect(() => {
    if (isCheckout) {
      document.body.classList.add("checkout-page");
      document.body.style.backgroundColor = "#F5F5F7";
      document.body.style.margin = "0";
      document.body.style.padding = "0";
      document.documentElement.style.backgroundColor = "#F5F5F7";
    } else {
      document.body.classList.remove("checkout-page");
      document.body.style.backgroundColor = "";
      document.body.style.margin = "";
      document.body.style.padding = "";
      document.documentElement.style.backgroundColor = "";
    }
    return () => {
      document.body.classList.remove("checkout-page");
      document.body.style.backgroundColor = "";
      document.body.style.margin = "";
      document.body.style.padding = "";
      document.documentElement.style.backgroundColor = "";
    };
  }, [isCheckout]);

  useEffect(() => {
    captureMarketingParams();
    track("visit");
    void import("@/lib/journey-tracker").then((m) => m.initJourneyTracking());
  }, []);

  // Cada mudança de rota gera page_view + fecha o engajamento da página anterior.
  const search = useRouterState({ select: (s) => s.location.searchStr });
  useEffect(() => {
    void import("@/lib/journey-tracker").then((m) => m.trackRouteChange(pathname, search));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, search]);
  return (
    <div
      className={
        isCheckout
          ? "flex min-h-screen flex-col bg-[#F5F5F7]"
          : "flex min-h-screen flex-col bg-background"
      }
    >
      {!isSecretPanel && !isCheckout && <CopyProtection />}
      {!isCheckout && <TrustStrip />}
      {!isCheckout && <Header />}
      <main className={isCheckout ? "flex-1 bg-[#F5F5F7] p-0 m-0" : "flex-1"}>
        <Outlet />
      </main>
      {!isCheckout && <Footer />}
      {!isCheckout && <CartDrawer />}
      {!isSecretPanel && !isCheckout && <PromoPopup />}
      {!isSecretPanel && !isCheckout && <ChatWidget />}
      <Toaster position="top-right" theme="light" richColors />
    </div>
  );
}
