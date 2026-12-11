import { useCallback, useEffect, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Bot, CheckCheck, CircleUserRound, SendHorizonal, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { adminSetChatMode } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ConversationRow {
  id: string;
  topic: string | null;
  mode: "bot" | "human" | "human_ai";
  attendant_name: string | null;
  status: "open" | "closed";
  visitor_device: string | null;
  visitor_city: string | null;
  visitor_name: string | null;
  visitor_phone: string | null;
  visitor_email: string | null;
  post_sale?: boolean;
  last_message_at: string;
  created_at: string;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  role: "visitor" | "bot" | "admin";
  content: string;
  created_at: string;
}

const TOPIC_LABELS: Record<string, string> = {
  produto: "🛹 Produto",
  rastreio: "📦 Rastreio",
  garantia: "🔄 Garantia",
  outros: "💬 Outros",
};

function timeAgo(ts: string): string {
  try {
    return formatDistanceToNow(new Date(ts), { locale: ptBR, addSuffix: true });
  } catch {
    return "";
  }
}

export default function AdminChat() {
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [unread, setUnread] = useState<Set<string>>(new Set());
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selectedId;
  const scrollRef = useRef<HTMLDivElement>(null);

  const sortConversations = useCallback((rows: ConversationRow[]) => {
    return [...rows].sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
  }, []);

  // Carga inicial + tempo real.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { data, error } = await supabase
        .from("chat_conversations")
        .select("*")
        .order("last_message_at", { ascending: false })
        .limit(50);
      if (cancelled) return;
      if (error) {
        console.error("AdminChat conversations:", error);
        toast.error("Não foi possível carregar as conversas");
      } else {
        setConversations(sortConversations((data ?? []) as ConversationRow[]));
      }
      setLoading(false);
    })();

    const channel = supabase
      .channel("admin-chat-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_conversations" },
        (payload) => {
          const row = payload.new as ConversationRow;
          if (!row?.id) return;
          setConversations((prev) => {
            const idx = prev.findIndex((c) => c.id === row.id);
            const next =
              idx === -1 ? [row, ...prev] : prev.map((c) => (c.id === row.id ? { ...c, ...row } : c));
            return sortConversations(next);
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages" },
        (payload) => {
          const msg = payload.new as MessageRow;
          if (!msg?.id) return;
          if (msg.conversation_id === selectedRef.current) {
            setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
          }
          if (msg.role === "visitor" && msg.conversation_id !== selectedRef.current) {
            setUnread((prev) => new Set(prev).add(msg.conversation_id));
          }
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [sortConversations]);

  // Carrega mensagens ao selecionar uma conversa.
  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("conversation_id", selectedId)
        .order("created_at", { ascending: true })
        .limit(300);
      if (cancelled) return;
      if (error) {
        console.error("AdminChat messages:", error);
      } else {
        setMessages((data ?? []) as MessageRow[]);
      }
    })();
    setUnread((prev) => {
      if (!prev.has(selectedId)) return prev;
      const next = new Set(prev);
      next.delete(selectedId);
      return next;
    });
  }, [selectedId]);

  // Auto-scroll.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const selected = conversations.find((c) => c.id === selectedId) ?? null;

  const sendReply = async () => {
    const text = input.trim();
    if (!text || !selectedId || sending) return;
    setSending(true);
    const { error } = await supabase
      .from("chat_messages")
      .insert({ conversation_id: selectedId, role: "admin", content: text });
    if (error) {
      console.error("AdminChat send:", error);
      toast.error("Mensagem não enviada");
    } else {
      setInput("");
      await supabase
        .from("chat_conversations")
        .update({ last_message_at: new Date().toISOString() })
        .eq("id", selectedId);
    }
    setSending(false);
  };

  const setMode = async (mode: "bot" | "human") => {
    if (!selectedId) return;
    try {
      await adminSetChatMode({ data: { conversationId: selectedId, mode } });
      toast.success(mode === "human" ? "Você assumiu a conversa" : "Bot reativado");
    } catch (error) {
      console.error("AdminChat mode:", error);
      toast.error("Não foi possível mudar o modo");
    }
  };

  const closeConversation = async () => {
    if (!selectedId) return;
    const { error } = await supabase
      .from("chat_conversations")
      .update({ status: "closed" })
      .eq("id", selectedId);
    if (error) {
      toast.error("Não foi possível encerrar");
    } else {
      toast.success("Conversa encerrada");
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-muted-foreground">Carregando conversas…</div>;
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      {/* Lista de conversas */}
      <div className="max-h-[620px] overflow-y-auto rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          Conversas ({conversations.length})
        </div>
        {conversations.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            Nenhuma conversa ainda. Quando um visitante abrir o chat, aparece aqui em tempo real.
          </p>
        ) : (
          conversations.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedId(c.id)}
              className={cn(
                "flex w-full flex-col gap-0.5 border-b border-border px-4 py-3 text-left transition-colors hover:bg-accent/50",
                selectedId === c.id && "bg-accent",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold">
                  {c.visitor_name ?? (TOPIC_LABELS[c.topic ?? "outros"] ?? "💬 Conversa")}
                </span>
                {unread.has(c.id) && (
                  <span className="inline-block size-2.5 rounded-full bg-primary" aria-label="Nova mensagem" />
                )}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span>{c.visitor_device === "mobile" ? "📱" : "💻"} {TOPIC_LABELS[c.topic ?? "outros"] ?? "Conversa"}</span>
                <span aria-hidden>•</span>
                <span>{timeAgo(c.last_message_at)}</span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5">
                {c.status === "closed" ? (
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">ENCERRADA</span>
                ) : c.mode === "human" ? (
                  <span className="rounded bg-green-500/15 px-1.5 py-0.5 text-[10px] font-bold text-green-600">VOCÊ ATENDENDO</span>
                ) : c.mode === "human_ai" ? (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-600">
                    ATENDENTE AUTO ({(c.attendant_name ?? "?").toUpperCase()})
                  </span>
                ) : (
                  <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">BOT ATIVO</span>
                )}
                {c.post_sale && (
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-bold text-foreground">PÓS-VENDA</span>
                )}
              </div>
            </button>
          ))
        )}
      </div>

      {/* Conversa selecionada */}
      <div className="flex h-[620px] flex-col rounded-xl border border-border bg-card">
        {!selected ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            Selecione uma conversa ao lado para visualizar.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
              <div className="text-sm">
                <span className="font-bold">
                  {selected.visitor_name ?? (TOPIC_LABELS[selected.topic ?? "outros"] ?? "Conversa")}
                </span>
                <span className="ml-2 text-xs text-muted-foreground">
                  {selected.visitor_device === "mobile" ? "📱 Mobile" : "💻 Desktop"}
                  {selected.visitor_city ? ` • ${selected.visitor_city}` : ""}
                  {` • entrou ${timeAgo(selected.created_at)}`}
                </span>
                {(selected.visitor_phone || selected.visitor_email) && (
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {selected.visitor_phone && <span className="mr-3">📞 {selected.visitor_phone}</span>}
                    {selected.visitor_email && <span>✉️ {selected.visitor_email}</span>}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {selected.status === "open" && (
                  <>
                    {selected.mode !== "human" && (
                      <Button size="sm" variant="default" onClick={() => void setMode("human")}>
                        <CircleUserRound className="size-4" /> Assumir conversa
                      </Button>
                    )}
                    {selected.mode !== "bot" && (
                      <Button size="sm" variant="outline" onClick={() => void setMode("bot")}>
                        <Bot className="size-4" /> Devolver ao bot
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => void closeConversation()}>
                      <XCircle className="size-4" /> Encerrar
                    </Button>
                  </>
                )}
                {selected.status === "closed" && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                    <CheckCheck className="size-4" /> Encerrada
                  </span>
                )}
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.map((m) => (
                <div key={m.id} className={cn("flex", m.role === "visitor" ? "justify-start" : "justify-end")}>
                  <div
                    className={cn(
                      "max-w-[75%] rounded-2xl px-3.5 py-2 text-sm",
                      m.role === "visitor"
                        ? "bg-muted text-foreground"
                        : m.role === "admin"
                          ? "bg-green-600 text-white"
                          : "bg-primary text-primary-foreground",
                    )}
                  >
                    <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wide opacity-70">
                      {m.role === "visitor" ? "Cliente" : m.role === "admin" ? (selected.attendant_name ?? "Atendente") : "Bot"}
                    </p>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    <p className="mt-0.5 text-right text-[10px] opacity-60">
                      {new Date(m.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {selected.status === "open" ? (
              <form
                className="flex items-center gap-2 border-t border-border p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendReply();
                }}
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    selected.mode === "human"
                      ? "Responder como atendente…"
                      : "Assuma a conversa para responder manualmente"
                  }
                  disabled={selected.mode !== "human"}
                />
                <Button type="submit" size="icon" disabled={sending || selected.mode !== "human" || !input.trim()}>
                  <SendHorizonal className="size-4" />
                </Button>
              </form>
            ) : (
              <div className="border-t border-border px-4 py-3 text-center text-xs text-muted-foreground">
                Conversa encerrada — o visitante pode iniciar uma nova a qualquer momento.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
