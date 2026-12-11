import { useEffect, useState } from "react";
import { Star, MessageSquareText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Submission = {
  id: string;
  name: string;
  rating: number;
  comment: string;
  created_at: string;
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function RatingStars({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-3.5 w-3.5 ${
            n <= value
              ? "fill-amber-400 text-amber-400"
              : "fill-muted text-muted"
          }`}
        />
      ))}
    </div>
  );
}

export default function ReviewSubmissions() {
  const [items, setItems] = useState<Submission[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("review_submissions")
        .select("id, name, rating, comment, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      setItems(data ?? []);
    })();
  }, []);

  return (
    <div className="max-w-3xl">
      <div className="mb-4 flex items-center gap-2">
        <MessageSquareText className="h-4 w-4 text-primary" />
        <h2 className="font-display text-base font-bold">
          Comentários recebidos
        </h2>
        {items && (
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold text-muted-foreground">
            {items.length}
          </span>
        )}
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Enviados pelo botão "Deixe um comentário" na seção de avaliações. Eles{" "}
        <strong className="text-foreground">não aparecem no site</strong> —
        só você vê aqui.
      </p>

      {items === null ? (
        <div className="text-sm text-muted-foreground">Carregando…</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-border bg-background/40 p-6 text-center text-sm text-muted-foreground">
          Nenhum comentário recebido ainda.
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded-2xl border border-border bg-background/40 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {item.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    {item.name}
                  </span>
                  <RatingStars value={item.rating} />
                </div>
                <span className="text-xs text-muted-foreground">
                  {formatDate(item.created_at)}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.comment}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
