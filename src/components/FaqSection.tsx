import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Truck, Repeat, HelpCircle } from "lucide-react";

const FAQS = [
  {
    icon: Truck,
    q: "Qual o prazo de entrega?",
    a: "O despacho acontece em até 48h após a confirmação do pagamento. O prazo e o valor do frete aparecem no momento de finalizar a compra, de acordo com o seu CEP.",
  },
  {
    icon: Repeat,
    q: "Posso trocar o produto?",
    a: "Sim. Você tem 7 dias corridos após o recebimento para desistir da compra e 12 meses de garantia contra defeitos de fabricação.",
  },
  {
    icon: HelpCircle,
    q: "Qual modelo é ideal para mim?",
    a: "6,5 polegadas para quem está começando, 8,5 Off-Road para terrenos irregulares, 10 polegadas para mais estabilidade e o Triciclo Drift para quem quer derrapagens. Fale com nosso atendimento se quiser ajuda.",
  },
];

export function FaqSection() {
  return (
    <section aria-label="Dúvidas frequentes" className="container-site">
      <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
        Dúvidas <span className="text-primary">frequentes</span>
      </h2>
      <p className="mb-3 mt-1 text-sm text-muted-foreground">
        Aqui você encontra as respostas para as principais perguntas.
      </p>

      <Accordion type="single" collapsible className="grid gap-3 lg:grid-cols-3">
        {FAQS.map(({ icon: Icon, q, a }) => (
          <AccordionItem
            key={q}
            value={q}
            className="rounded-xl border border-border bg-card px-4"
          >
            <AccordionTrigger className="gap-3 text-left text-sm font-semibold hover:no-underline">
              <span className="flex min-w-0 items-center gap-3">
                <Icon className="h-4 w-4 shrink-0 text-primary" />
                <span className="min-w-0">{q}</span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground">
              {a}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
