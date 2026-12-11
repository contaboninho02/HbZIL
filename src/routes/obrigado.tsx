import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Package, ShoppingBag } from "lucide-react";
import { useEffect } from "react";
import { clearDirectCheckoutItem } from "@/lib/checkoutUrl";
import { useCartStore } from "@/stores/cartStore";

export const Route = createFileRoute("/obrigado")({
  head: () => ({
    meta: [
      { title: "Pedido confirmado — Hoverboard Brasil" },
      {
        name: "description",
        content:
          "Recebemos o seu pedido! Acompanhe o status e o código de rastreio pela página Meus pedidos.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ObrigadoPage,
});

function ObrigadoPage() {
  const clearCart = useCartStore((s) => s.clearCart);

  // Compra concluída: limpa o carrinho e o item de compra direta.
  useEffect(() => {
    clearCart();
    clearDirectCheckoutItem();
  }, [clearCart]);

  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center sm:py-24">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-checkout-green/10">
        <CheckCircle2 className="h-10 w-10 text-checkout-green" />
      </div>
      <h1 className="font-display text-3xl font-black text-foreground sm:text-4xl">
        Pedido recebido com sucesso!
      </h1>
      <p className="mt-4 text-sm text-muted-foreground sm:text-base">
        Obrigado pela compra! Você receberá a confirmação por e-mail. Pagamentos via PIX são
        confirmados em poucos minutos; no cartão, a análise costuma ser rápida.
      </p>
      <p className="mt-2 text-sm text-muted-foreground sm:text-base">
        Assim que o pedido for postado, o código de rastreio ficará disponível na área de
        acompanhamento.
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Link
          to="/meus-pedidos"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition-colors hover:brightness-110"
        >
          <Package className="h-4 w-4" />
          Acompanhar meu pedido
        </Link>
        <Link
          to="/"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-surface px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface/70"
        >
          <ShoppingBag className="h-4 w-4" />
          Continuar comprando
        </Link>
      </div>
    </main>
  );
}
