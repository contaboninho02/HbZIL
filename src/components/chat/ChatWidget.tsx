import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { toast } from "sonner";
import atendenteAvatar from "@/assets/chat-atendente.png";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { pollChat, sendHumanMessage, startChat } from "@/lib/chat.functions";
import { chatLeadSchema, type ChatLead, type ChatMode, type ChatRole, type ChatTopic } from "@/lib/chat.schemas";
import { useChatEnabled } from "@/lib/store-settings";

const TOKEN_KEY = "hb_chat_token";
const SESSION_KEY = "hb_sess_id";
const LEAD_KEY = "hb_chat_lead";

function readStoredLead(): ChatLead | null {
  try {
    const raw = sessionStorage.getItem(LEAD_KEY);
    if (!raw) return null;
    const parsed = chatLeadSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

interface LocalMessage {
  id: string;
  role: ChatRole;
  content: string;
  streaming?: boolean;
}

const TOPICS: Array<{ id: ChatTopic; emoji: string; label: string }> = [
  { id: "produto", emoji: "🛹", label: "Dúvidas sobre produtos" },
  { id: "rastreio", emoji: "📦", label: "Rastrear meu pedido" },
  { id: "garantia", emoji: "🔄", label: "Trocas e garantia" },
  { id: "outros", emoji: "💬", label: "Outros assuntos" },
];

function getChatToken(): string {
  try {
    const existing = sessionStorage.getItem(TOKEN_KEY);
    if (existing && existing.length >= 16) return existing;
    const token = crypto.randomUUID();
    sessionStorage.setItem(TOKEN_KEY, token);
    return token;
  } catch {
    return crypto.randomUUID();
  }
}

function getDevice(): string {
  return window.matchMedia("(max-width: 768px)").matches ? "mobile" : "desktop";
}

function newId(): string {
  return crypto.randomUUID();
}

export function ChatWidget() {
  const chatEnabled = useChatEnabled();
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const [starting, setStarting] = useState(false);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [mode, setMode] = useState<ChatMode>("bot");
  const [convStatus, setConvStatus] = useState<"open" | "closed">("open");
  const [attendantName, setAttendantName] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [sendState, setSendState] = useState<"ready" | "submitted" | "streaming">("ready");
  const [lead, setLead] = useState<ChatLead | null>(() => readStoredLead());
  const [leadForm, setLeadForm] = useState<ChatLead>(() => readStoredLead() ?? { name: "", phone: "", email: "" });
  const [leadError, setLeadError] = useState<string | null>(null);

  const submitLead = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = chatLeadSchema.safeParse(leadForm);
    if (!parsed.success) {
      setLeadError(parsed.error.issues[0]?.message ?? "Verifique os dados informados.");
      return;
    }
    setLeadError(null);
    try {
      sessionStorage.setItem(LEAD_KEY, JSON.stringify(parsed.data));
    } catch {
      /* noop */
    }
    setLead(parsed.data);
  };

  const lastTsRef = useRef<string | null>(null);
  const knownIdsRef = useRef<Set<string>>(new Set());
  const pollingRef = useRef(false);

  const mergeServerMessages = useCallback((server: Array<LocalMessage & { created_at: string }>) => {
    // Filtra e marca fora do setMessages: o updater precisa ser puro
    // (StrictMode o executa duas vezes — efeito colateral dentro dele perde mensagens).
    const fresh = server.filter((m) => !knownIdsRef.current.has(m.id));
    if (fresh.length === 0) return;
    for (const m of fresh) {
      knownIdsRef.current.add(m.id);
      if (!lastTsRef.current || m.created_at > lastTsRef.current) {
        lastTsRef.current = m.created_at;
      }
    }
    setMessages((prev) => {
      const next = prev.slice();
      for (const m of fresh) {
        const idx = next.findIndex(
          (p) => p.streaming && p.role === m.role && p.content === m.content,
        );
        if (idx >= 0) {
          next[idx] = { id: m.id, role: m.role, content: m.content };
        } else {
          next.push({ id: m.id, role: m.role, content: m.content });
        }
      }
      return next;
    });
  }, []);

  const poll = useCallback(async () => {
    if (pollingRef.current) return;
    pollingRef.current = true;
    try {
      const token = getChatToken();
      const res = await pollChat({
        data: { token, after: lastTsRef.current ?? undefined },
      });
      if (res.status === "none") return;
      setMode(res.mode ?? "bot");
      setConvStatus(res.status);
      setAttendantName(res.attendantName ?? null);
      setTyping(Boolean(res.typing));
      mergeServerMessages(res.messages as Array<LocalMessage & { created_at: string }>);
    } catch {
      /* polling nunca quebra a UX */
    } finally {
      pollingRef.current = false;
    }
  }, [mergeServerMessages]);

  useEffect(() => {
    if (!open || !started) return;
    void poll();
    const interval = setInterval(() => void poll(), 4000);
    return () => clearInterval(interval);
  }, [open, started, poll]);

  useEffect(() => {
    if (chatEnabled === false) setOpen(false);
  }, [chatEnabled]);

  const chooseTopic = async (topic: ChatTopic) => {
    if (starting) return;
    setStarting(true);
    try {
      const token = getChatToken();
      let sessionId: string | undefined;
      try {
        sessionId = localStorage.getItem(SESSION_KEY) ?? undefined;
      } catch {
        sessionId = undefined;
      }
      if (!lead) return;
      const res = await startChat({
        data: { token, topic, device: getDevice(), sessionId, lead },
      });
      setMode(res.mode);
      setConvStatus(res.status);
      setAttendantName(res.attendantName ?? null);
      if (res.greeting) {
        knownIdsRef.current.add(res.greeting.id);
        lastTsRef.current = res.greeting.created_at;
        setMessages([
          { id: res.greeting.id, role: res.greeting.role as ChatRole, content: res.greeting.content },
        ]);
      } else {
        const full = await pollChat({ data: { token } });
        if (full.status !== "none") {
          const server = full.messages as Array<LocalMessage & { created_at: string }>;
          for (const m of server) knownIdsRef.current.add(m.id);
          if (server.length > 0) lastTsRef.current = server[server.length - 1].created_at;
          setMessages(server.map((m) => ({ id: m.id, role: m.role, content: m.content })));
        }
      }
      setStarted(true);
    } catch {
      toast.error("Não foi possível iniciar o atendimento. Tente novamente.");
    } finally {
      setStarting(false);
    }
  };

  const sendWithBot = async (text: string) => {
    const token = getChatToken();
    const botId = newId();
    setSendState("submitted");
    try {
      const resp = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, message: text }),
      });
      if (!resp.ok || !resp.body) throw new Error(`HTTP ${resp.status}`);
      const respMode = resp.headers.get("X-Chat-Mode");

      setSendState("streaming");
      setMessages((prev) => [...prev, { id: botId, role: "bot", content: "", streaming: true }]);

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        const current = acc;
        setMessages((prev) =>
          prev.map((m) => (m.id === botId ? { ...m, content: current } : m)),
        );
      }
      if (respMode === "human" || respMode === "human_ai") setMode(respMode);
      // Reconcilia com a mensagem persistida pelo servidor.
      setTimeout(() => void poll(), 1200);
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== botId));
      toast.error("Não consegui responder agora. Tente novamente em instantes.");
    } finally {
      setSendState("ready");
    }
  };

  const handleSubmit = async (input: PromptInputMessage) => {
    const text = input.text.trim();
    if (!text || sendState !== "ready" || convStatus !== "open") return;
    setMessages((prev) => [...prev, { id: newId(), role: "visitor", content: text }]);

    if (mode !== "bot") {
      try {
        const res = await sendHumanMessage({ data: { token: getChatToken(), content: text } });
        if (res.ok === false) setMode("bot");
      } catch {
        toast.error("Mensagem não enviada. Tente novamente.");
      }
      return;
    }
    await sendWithBot(text);
  };

  const restartConversation = () => {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* noop */
    }
    knownIdsRef.current = new Set();
    lastTsRef.current = null;
    setMessages([]);
    setStarted(false);
    setConvStatus("open");
    setMode("bot");
    setAttendantName(null);
    setTyping(false);
  };

  // null = configuração ainda carregando; false = chat desativado no painel.
  if (chatEnabled !== true) return null;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir atendimento"
          className="fixed bottom-5 right-5 z-50 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-transform hover:scale-105 sm:size-14"
        >
          <MessageCircle className="relative size-5 sm:size-6" />
        </button>
      )}

      {open && (
        <div
          className="fixed inset-x-0 bottom-0 z-50 flex h-[100dvh] flex-col border border-border bg-background shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[620px] sm:max-h-[80dvh] sm:w-[390px] sm:rounded-2xl"
          role="dialog"
          aria-label="Atendimento Hoverboard Brasil"
        >
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-border bg-primary px-4 py-3 sm:rounded-t-2xl">
            <img
              src={atendenteAvatar}
              alt={attendantName ? `Atendente ${attendantName}` : "Atendente"}
              className="size-10 rounded-full border border-white/40 bg-white object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-primary-foreground">
                {attendantName ?? "Atendimento Hoverboard Brasil"}
              </p>
              <p className="flex items-center gap-1.5 text-[11px] text-primary-foreground/80">
                <span className="inline-block size-1.5 rounded-full bg-green-400" />
                Online agora
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar atendimento"
              className="rounded-full p-1.5 text-primary-foreground/80 transition-colors hover:bg-white/10 hover:text-primary-foreground"
            >
              <X className="size-5" />
            </button>
          </div>

          {!started && !lead ? (
            <form
              onSubmit={submitLead}
              className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-8"
            >
              <img
                src={atendenteAvatar}
                alt="Atendente"
                className="size-20 rounded-full bg-primary/5 object-cover"
              />
              <div className="text-center">
                <p className="font-display text-lg font-bold">Olá! Como podemos ajudar?</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Antes de começar, nos conte rapidinho quem você é:
                </p>
              </div>
              <div className="grid w-full gap-2.5">
                <input
                  type="text"
                  value={leadForm.name}
                  onChange={(e) => setLeadForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Seu nome"
                  autoComplete="name"
                  maxLength={80}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
                />
                <input
                  type="tel"
                  value={leadForm.phone}
                  onChange={(e) => setLeadForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="WhatsApp com DDD"
                  autoComplete="tel"
                  maxLength={20}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
                />
                <input
                  type="email"
                  value={leadForm.email}
                  onChange={(e) => setLeadForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="Seu e-mail"
                  autoComplete="email"
                  maxLength={255}
                  className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
                />
              </div>
              {leadError && (
                <p className="text-center text-xs font-semibold text-destructive">{leadError}</p>
              )}
              <button
                type="submit"
                className="w-full rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:brightness-110"
              >
                Continuar
              </button>
            </form>
          ) : !started ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-8">
              <img
                src={atendenteAvatar}
                alt="Atendente"
                className="size-20 rounded-full bg-primary/5 object-cover"
              />
              <div className="text-center">
                <p className="font-display text-lg font-bold">
                  Olá, {lead?.name.trim().split(/\s+/)[0]}! Como podemos ajudar?
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Escolha um assunto para começar:
                </p>
              </div>
              <div className="grid w-full gap-2">
                {TOPICS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    disabled={starting}
                    onClick={() => void chooseTopic(t.id)}
                    className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 text-left text-sm font-semibold transition-colors hover:border-primary/50 hover:bg-primary/5 disabled:opacity-50"
                  >
                    <span className="text-xl" aria-hidden>
                      {t.emoji}
                    </span>
                    {t.label}
                  </button>
                ))}
              </div>
              {starting && <Shimmer className="text-xs">Iniciando atendimento…</Shimmer>}
            </div>
          ) : (
            <>
              {mode !== "bot" && convStatus === "open" && (
                <div className="border-b border-border bg-primary/5 px-4 py-1.5 text-center text-[11px] font-semibold text-primary">
                  Você está falando com {attendantName ?? "uma atendente"}
                </div>
              )}

              <Conversation className="flex-1">
                <ConversationContent className="gap-3 px-3 py-3">
                  {messages.map((m) => (
                    <div key={m.id}>
                      {m.role === "admin" && (
                        <p className="mb-0.5 pl-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                          {attendantName ?? "Atendente"}
                        </p>
                      )}
                      <Message from={m.role === "visitor" ? "user" : "assistant"}>
                        <MessageContent
                          className={
                            m.role === "visitor"
                              ? "bg-primary text-primary-foreground"
                              : "bg-transparent"
                          }
                        >
                          {m.content ? (
                            <MessageResponse>{m.content}</MessageResponse>
                          ) : (
                            <Shimmer className="text-sm">Digitando…</Shimmer>
                          )}
                        </MessageContent>
                      </Message>
                    </div>
                  ))}
                  {sendState === "submitted" && (
                    <Message from="assistant">
                      <MessageContent className="bg-transparent">
                        <Shimmer className="text-sm">Digitando…</Shimmer>
                      </MessageContent>
                    </Message>
                  )}
                  {typing && sendState === "ready" && (
                    <Message from="assistant">
                      <MessageContent className="bg-transparent">
                        <Shimmer className="text-sm">{`${attendantName ?? "Atendente"} está digitando…`}</Shimmer>
                      </MessageContent>
                    </Message>
                  )}
                </ConversationContent>
                <ConversationScrollButton />
              </Conversation>

              {convStatus === "closed" ? (
                <div className="border-t border-border px-4 py-4 text-center">
                  <p className="text-sm text-muted-foreground">
                    Este atendimento foi encerrado. Obrigado pelo contato! 💙
                  </p>
                  <button
                    type="button"
                    onClick={restartConversation}
                    className="mt-3 rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground hover:brightness-110"
                  >
                    Iniciar nova conversa
                  </button>
                </div>
              ) : (
                <div className="border-t border-border p-2">
                  <PromptInput onSubmit={handleSubmit}>
                    <PromptInputTextarea
                      autoFocus
                      placeholder="Digite sua mensagem…"
                      disabled={sendState !== "ready"}
                    />
                    <PromptInputFooter className="justify-end">
                      <PromptInputSubmit
                        status={sendState === "ready" ? "ready" : sendState}
                        disabled={sendState !== "ready"}
                      />
                    </PromptInputFooter>
                  </PromptInput>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
