import { useState } from "react";
import { Star, BadgeCheck, Loader2, Send } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
const logoBadge = { url: "/media/logo-hoverboard-badge.png" };
import avatarJoao from "@/assets/avatar-joao.jpg";
import avatarJessica from "@/assets/avatar-jessica.jpg";
import avatarEduardo from "@/assets/avatar-eduardo.jpg";
import avatarCamila from "@/assets/avatar-camila.jpg";

type Review = {
  name: string;
  initials: string;
  color: string;
  date: string;
  text: string;
  photo?: string;
};

const REVIEWS: Review[] = [
  {
    name: "João Vitor C. Neto",
    initials: "JV",
    color: "bg-emerald-600",
    date: "há 2 dias",
    text: "Produto excelente! Chegou antes do prazo e meu filho não desgruda mais.",
    photo: avatarJoao,
  },
  {
    name: "Jéssica Ballarini",
    initials: "JB",
    color: "bg-rose-500",
    date: "há 4 dias",
    text: "Qualidade impressionante. Entrega rápida, segura e o atendimento foi impecável.",
    photo: avatarJessica,
  },
  {
    name: "Eduardo Linhares",
    initials: "EL",
    color: "bg-teal-600",
    date: "há 5 dias",
    text: "Hoverboard de altíssima qualidade, bateria dura muito. Recomendo demais!",
    photo: avatarEduardo,
  },
  {
    name: "Franco P D'andrea",
    initials: "FD",
    color: "bg-indigo-500",
    date: "há 1 semana",
    text: "Excelente atendimento pelo WhatsApp. Produto funcional e muito confortável.",
  },
  {
    name: "Marcos Paulo Paro",
    initials: "MP",
    color: "bg-emerald-700",
    date: "há 1 semana",
    text: "Muito bom! Comprei para minha filha e ela amou. Nota dez.",
  },
  {
    name: "Camila Rodrigues",
    initials: "CR",
    color: "bg-amber-600",
    date: "há 2 semanas",
    text: "Melhor custo-benefício que encontrei. Loja séria e produto original.",
    photo: avatarCamila,
  },
  {
    name: "Rafael Souza",
    initials: "RS",
    color: "bg-sky-600",
    date: "há 2 semanas",
    text: "Comprei o 8,5 offroad e aguenta qualquer terreno. Entrega em 2 dias!",
  },
  {
    name: "Patrícia Mendes",
    initials: "PM",
    color: "bg-fuchsia-600",
    date: "há 3 semanas",
    text: "Atendimento nota mil, tiraram todas as minhas dúvidas antes da compra.",
  },
];

function GoogleG({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  );
}

function Stars() {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <article className="flex h-full flex-col rounded-2xl bg-slate-100 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {review.photo ? (
            <img
              src={review.photo}
              alt={`Foto de ${review.name}`}
              className="h-10 w-10 shrink-0 rounded-full object-cover"
              loading="lazy"
              width={40}
              height={40}
            />
          ) : (
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${review.color}`}
              aria-hidden="true"
            >
              {review.initials}
            </span>
          )}
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-800">
              {review.name}
            </h3>
            <p className="text-xs text-slate-500">{review.date}</p>
          </div>
        </div>
        <GoogleG className="h-5 w-5 shrink-0" />
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <Stars />
        <BadgeCheck className="h-4 w-4 fill-sky-500 text-white" />
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-700">
        {review.text}
      </p>
    </article>
  );
}

/* ---------- formulário de comentário (não aparece publicamente) ---------- */

const REVIEW_THROTTLE_KEY = "hb_review_last_sent";
const REVIEW_THROTTLE_MS = 24 * 60 * 60 * 1000;

function RatingInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const [hover, setHover] = useState(0);
  const active = hover || value;
  return (
    <div
      className="flex items-center gap-1"
      role="radiogroup"
      aria-label="Sua nota de 1 a 5 estrelas"
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} estrela${n > 1 ? "s" : ""}`}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)}
          className="p-0.5 transition-transform hover:scale-110"
        >
          <Star
            className={`h-7 w-7 transition-colors ${
              n <= active
                ? "fill-amber-400 text-amber-400"
                : "fill-slate-200 text-slate-200"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function ReviewForm() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"form" | "sending" | "sent">("form");

  const reset = () => {
    setState("form");
    setName("");
    setRating(5);
    setComment("");
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lastSent = Number(localStorage.getItem(REVIEW_THROTTLE_KEY) ?? 0);
    if (Date.now() - lastSent < REVIEW_THROTTLE_MS) {
      toast.info("Você já enviou um comentário recentemente. Obrigado!");
      return;
    }
    if (name.trim().length < 2 || comment.trim().length < 2) return;
    setState("sending");
    const { error } = await supabase.from("review_submissions").insert({
      name: name.trim(),
      rating,
      comment: comment.trim(),
    });
    if (error) {
      setState("form");
      toast.error("Não foi possível enviar. Tente novamente.");
      return;
    }
    localStorage.setItem(REVIEW_THROTTLE_KEY, String(Date.now()));
    setState("sent");
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setTimeout(reset, 200);
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-full border border-border bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          Deixe um comentário
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {state === "sent" ? (
          <div className="flex flex-col items-center py-6 text-center">
            <BadgeCheck className="h-14 w-14 fill-checkout-green text-white" />
            <DialogTitle className="mt-4 text-xl">Comentário enviado!</DialogTitle>
            <p className="mt-2 text-sm text-muted-foreground">
              Obrigado, {name.trim().split(" ")[0]}! Recebemos seu comentário
              com sucesso. Ele passa por uma análise antes de ser publicado.
            </p>
            <Button className="mt-6 w-full" onClick={() => setOpen(false)}>
              Fechar
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Deixe seu comentário</DialogTitle>
              <DialogDescription>
                Conte como foi sua experiência com a Hoverboard Brasil.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={onSubmit} className="mt-2 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="review-name">Seu nome</Label>
                <Input
                  id="review-name"
                  required
                  maxLength={80}
                  placeholder="Ex.: Maria Silva"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Sua nota</Label>
                <RatingInput value={rating} onChange={setRating} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="review-comment">Comentário</Label>
                <Textarea
                  id="review-comment"
                  required
                  maxLength={1000}
                  rows={4}
                  placeholder="Conte para a gente o que você achou..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={state === "sending"}
              >
                {state === "sending" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {state === "sending" ? "Enviando..." : "Enviar comentário"}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ReviewsSection() {
  return (
    <section
      aria-label="Avaliações de clientes"
      className="container-site py-6 sm:py-10"
    >
      <div className="mb-4 sm:mb-6">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Quem compra, se encanta
        </h2>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Confira a opinião de quem já recebeu o produto
        </p>
      </div>

      {/* Card de resumo */}
      <div className="mb-4 flex flex-col gap-4 rounded-2xl bg-slate-100 p-5 sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <img
            src={logoBadge.url}
            alt="Hoverboard Brasil"
            className="h-16 w-16 shrink-0 rounded-full bg-white object-contain p-1 ring-1 ring-slate-200"
            loading="lazy"
          />
          <div>
            <div className="text-sm font-bold text-slate-800">
              Hoverboard Brasil
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="text-sm font-bold text-amber-500">4.6</span>
              <Stars />
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
              <span className="font-semibold text-slate-600">424</span>
              avaliações sobre
              <span className="inline-flex items-center gap-0.5 font-semibold">
                <GoogleG className="h-3.5 w-3.5" />
                Google
              </span>
            </div>
          </div>
        </div>
        <ReviewForm />
      </div>

      {/* Marquee infinito de avaliações */}
      <div
        className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
        aria-label="Avaliações de clientes em rolagem contínua"
      >
        <div className="animate-reviews-marquee flex w-max gap-3 pr-3">
          {[...REVIEWS, ...REVIEWS].map((review, i) => (
            <div
              key={`${review.name}-${i}`}
              className="w-[280px] shrink-0 sm:w-[340px]"
              aria-hidden={i >= REVIEWS.length}
            >
              <ReviewCard review={review} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
