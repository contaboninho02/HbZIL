import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatBRL } from "@/lib/shopify";
import { calcularParcelas, taxaEfetiva } from "@/lib/installments";

interface Props {
  price: number;
  currencyCode: string;
}

export function InstallmentsDialog({ price, currencyCode }: Props) {
  const [open, setOpen] = useState(false);
  const pixPrice = price * 0.9;
  // Juros compostos de 2,99% a.m. — mesma regra do checkout.
  // Base: preço cheio, sem o desconto PIX de 10%.
  const rows = calcularParcelas(price);
  const max = rows[rows.length - 1];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div className="mt-1 text-sm text-muted-foreground">
        em até <span className="font-bold text-foreground">{max.n}x</span> de{" "}
        {formatBRL(max.parcela, currencyCode)}
      </div>
      <div className="mt-1">
        <DialogTrigger asChild>
          <button
            type="button"
            className="text-xs font-semibold uppercase tracking-wider text-primary underline-offset-4 hover:underline"
          >
            Ver todas as parcelas
          </button>
        </DialogTrigger>
      </div>

      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-black">
            Formas de pagamento
          </DialogTitle>
        </DialogHeader>

        {/* PIX */}
        <div className="rounded-xl border-2 border-brand-green/40 bg-brand-green/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-brand-green">
                PIX
              </div>
              <div className="font-display text-2xl font-black text-brand-green">
                {formatBRL(pixPrice, currencyCode)}
              </div>
              <div className="text-xs text-muted-foreground">
                Pagamento à vista
              </div>
            </div>
            <span className="rounded-full bg-brand-green px-3 py-1 text-xs font-bold uppercase tracking-wider text-background">
              10% OFF
            </span>
          </div>
        </div>

        {/* Cartão */}
        <div className="mt-2">
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Cartão de crédito
          </div>
          <div className="max-h-80 overflow-y-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted/60 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-left font-bold">Parcelas</th>
                  <th className="px-3 py-2 text-right font-bold">Valor</th>
                  <th className="px-3 py-2 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.n} className="border-t border-border">
                    <td className="px-3 py-2 font-semibold">
                      {r.n}x{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        {r.semJuros
                          ? "sem juros"
                          : `(${taxaEfetiva(r.n).toFixed(2).replace(".", ",")}% juros)`}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      {formatBRL(r.parcela, currencyCode)}
                    </td>
                    <td className="px-3 py-2 text-right text-muted-foreground">
                      {formatBRL(r.total, currencyCode)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Apenas a parcela de 1x é sem juros. Demais parcelas possuem juros de
            2,99% ao mês. Valores simulados — o valor final é confirmado no
            checkout.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
