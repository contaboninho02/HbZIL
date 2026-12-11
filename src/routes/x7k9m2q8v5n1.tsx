import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { getMyAdminRole, claimAdminRole, logPanelAccess } from "@/lib/admin.functions";

const RealtimeMap = lazy(() => import("@/components/admin/RealtimeMap"));
const AdminChat = lazy(() => import("@/components/admin/AdminChat"));
const PanelAccessLog = lazy(() => import("@/components/admin/PanelAccessLog"));
const StoreSettings = lazy(() => import("@/components/admin/StoreSettings"));
const ReviewSubmissions = lazy(() => import("@/components/admin/ReviewSubmissions"));

export const Route = createFileRoute("/x7k9m2q8v5n1")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Hoverboard Brasil - Mobilidade Elétrica" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: SecretPanel,
});

type Phase = "loading" | "hidden404" | "login" | "mfa_setup" | "mfa_challenge" | "granted";

/* ---------------- throttle local de tentativas ---------------- */

const LOCK_KEY = "hb_panel_lock";
const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60 * 1000;

function readLock(): { fails: number; until: number } {
  if (typeof window === "undefined") return { fails: 0, until: 0 };
  try {
    return JSON.parse(localStorage.getItem(LOCK_KEY) || "") ?? { fails: 0, until: 0 };
  } catch {
    return { fails: 0, until: 0 };
  }
}
function lockedFor(): number {
  const { until } = readLock();
  return Math.max(0, until - Date.now());
}
function registerFail() {
  const cur = readLock();
  const fails = cur.fails + 1;
  const until = fails >= MAX_ATTEMPTS ? Date.now() + LOCK_MS : 0;
  localStorage.setItem(LOCK_KEY, JSON.stringify({ fails: until ? 0 : fails, until }));
}
function clearFails() {
  localStorage.removeItem(LOCK_KEY);
}
function blockedToast(): boolean {
  const ms = lockedFor();
  if (ms > 0) {
    toast.error(`Muitas tentativas. Tente novamente em ${Math.ceil(ms / 60000)} min.`);
    return true;
  }
  return false;
}

function getDevice(): string {
  return window.matchMedia("(max-width: 768px)").matches ? "mobile" : "desktop";
}

/* ---------------- página ---------------- */

function SecretPanel() {
  const [phase, setPhase] = useState<Phase>("loading");
  const myRoleFn = useServerFn(getMyAdminRole);
  const claimFn = useServerFn(claimAdminRole);
  const logFn = useServerFn(logPanelAccess);

  const revealedRef = useRef(false);
  const clickTimesRef = useRef<number[]>([]);
  const visitLoggedRef = useRef(false);

  const evaluate = async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setPhase("loading");
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      setPhase(revealedRef.current ? "login" : "hidden404");
      return;
    }

    let { isAdmin, mfaVerified } = await myRoleFn();

    if (!isAdmin) {
      // Só tem efeito no primeiro acesso de todos (nenhum admin existe ainda).
      const res = await claimFn();
      if (res.ok) {
        const again = await myRoleFn();
        isAdmin = again.isAdmin;
        mfaVerified = again.mfaVerified;
      }
    }

    if (!isAdmin) {
      // Autenticou, mas não é o dono: registra e expulsa sem revelar nada.
      void logFn({ data: { phase: "denied", device: getDevice() } });
      await supabase.auth.signOut();
      return; // o listener de SIGNED_OUT devolve a tela ao 404
    }

    // Verificação em duas etapas obrigatória.
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const verifiedTotp = (factors?.totp ?? []).filter((f) => f.status === "verified");

    if (verifiedTotp.length === 0) return setPhase("mfa_setup");
    if (!mfaVerified) {
      void logFn({ data: { phase: "mfa", device: getDevice() } });
      return setPhase("mfa_challenge");
    }
    setPhase("granted");
  };

  useEffect(() => {
    // Alarme silencioso: qualquer abertura desta rota fica registrada.
    if (!visitLoggedRef.current) {
      visitLoggedRef.current = true;
      void logFn({ data: { phase: "visit", device: getDevice() } }).catch(() => {});
    }
    void evaluate();
    // Só reage a transições reais de identidade.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setPhase(revealedRef.current ? "login" : "hidden404");
        return;
      }
      if (event !== "SIGNED_IN" && event !== "MFA_CHALLENGE_VERIFIED") return;
      void evaluate({ silent: true });
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Gesto secreto: 5 cliques no "404" em até 3 segundos revelam o login.
  const handleSecretClick = () => {
    const now = Date.now();
    clickTimesRef.current = [...clickTimesRef.current.filter((t) => now - t < 3000), now];
    if (clickTimesRef.current.length >= 5) {
      clickTimesRef.current = [];
      revealedRef.current = true;
      void logFn({ data: { phase: "login", device: getDevice() } }).catch(() => {});
      setPhase("login");
    }
  };

  if (phase === "loading") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="text-sm text-muted-foreground">Carregando…</div>
      </div>
    );
  }

  if (phase === "granted") {
    return <Dashboard />;
  }

  if (phase === "mfa_setup" || phase === "mfa_challenge") {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
        <h1 className="mb-6 text-center font-display text-2xl font-bold">
          Verificação em duas etapas
        </h1>
        {phase === "mfa_setup" ? (
          <MfaSetup onDone={() => void evaluate({ silent: true })} />
        ) : (
          <MfaChallenge onDone={() => void evaluate({ silent: true })} />
        )}
      </div>
    );
  }

  if (phase === "login") {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
        <AccessForm onDone={() => void evaluate()} />
      </div>
    );
  }

  // Padrão para qualquer visitante: uma página 404 comum do site.
  return <FakeNotFound onSecretClick={handleSecretClick} />;
}

/* ---------------- 404 disfarçado ---------------- */

function FakeNotFound({ onSecretClick }: { onSecretClick: () => void }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1
          className="cursor-default select-none font-display text-7xl font-black text-primary"
          onClick={onSecretClick}
        >
          404
        </h1>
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

/* ---------------- 2FA ---------------- */

function MfaSetup({ onDone }: { onDone: () => void }) {
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string>("");
  const [factorId, setFactorId] = useState<string>("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      // Limpa fatores pendentes de tentativas anteriores.
      const { data: factors } = await supabase.auth.mfa.listFactors();
      for (const f of factors?.all ?? []) {
        if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `painel-${Date.now()}`,
      });
      if (error || !data) {
        setError(error?.message ?? "Não foi possível iniciar a configuração");
        return;
      }
      setFactorId(data.id);
      setQr(data.totp.qr_code);
      setSecret(data.totp.secret);
    })();
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length < 6) return;
    setLoading(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    setLoading(false);
    if (error) {
      toast.error("Código inválido. Tente novamente.");
      return;
    }
    toast.success("Verificação em duas etapas ativada");
    onDone();
  };

  if (error) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-sm text-destructive">{error}</p>
        <Button
          variant="outline"
          className="w-full"
          onClick={() => void supabase.auth.signOut()}
        >
          Sair
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <p className="text-center text-sm text-muted-foreground">
        Escaneie o QR Code no Google Authenticator (ou Authy) e digite o código de 6 dígitos para
        ativar.
      </p>
      <div className="flex justify-center">
        {qr ? (
          <img
            src={qr}
            alt="QR Code de verificação em duas etapas"
            className="h-48 w-48 rounded-md bg-white p-2"
          />
        ) : (
          <div className="h-48 w-48 animate-pulse rounded-md bg-muted" />
        )}
      </div>
      {secret && (
        <p className="break-all text-center text-xs text-muted-foreground">
          Chave manual: <span className="font-mono">{secret}</span>
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor="mfa-setup-code">Código de 6 dígitos</Label>
        <Input
          id="mfa-setup-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        />
      </div>
      <Button type="submit" className="w-full" disabled={loading || !factorId}>
        {loading ? "Validando..." : "Ativar"}
      </Button>
      <button
        type="button"
        onClick={() => void supabase.auth.signOut()}
        className="block w-full text-center text-sm text-muted-foreground hover:text-primary"
      >
        Sair
      </button>
    </form>
  );
}

function MfaChallenge({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (blockedToast()) return;
    if (code.length < 6) return;
    setLoading(true);
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const factor = (factors?.totp ?? []).find((f) => f.status === "verified");
    if (!factor) {
      setLoading(false);
      return toast.error("Nenhum autenticador cadastrado");
    }
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    setLoading(false);
    if (error) {
      registerFail();
      setCode("");
      return toast.error("Código inválido");
    }
    clearFails();
    onDone();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <p className="text-center text-sm text-muted-foreground">
        Digite o código de 6 dígitos do seu autenticador.
      </p>
      <div className="space-y-2">
        <Label htmlFor="mfa-code">Código</Label>
        <Input
          id="mfa-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Verificando..." : "Verificar"}
      </Button>
      <button
        type="button"
        onClick={() => void supabase.auth.signOut()}
        className="block w-full text-center text-sm text-muted-foreground hover:text-primary"
      >
        Sair
      </button>
    </form>
  );
}

/* ---------------- acesso ---------------- */

function AccessForm({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (blockedToast()) return;
    if (password.length < 8) {
      registerFail();
      return toast.error("Credenciais inválidas");
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      // Fallback do primeiro acesso de todos: se ainda não existe conta nenhuma,
      // cria aqui e o evaluate tenta o claim (que só funciona sem admin algum).
      // Para qualquer outra pessoa, isso falha ou cria uma conta comum sem
      // permissão — e a tela nunca diz qual dos dois aconteceu.
      const { data: su, error: suError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin + "/x7k9m2q8v5n1" },
      });
      const alreadyRegistered = su.user && (su.user.identities?.length ?? 0) === 0;
      if (suError || alreadyRegistered) {
        registerFail();
        setLoading(false);
        return toast.error("Credenciais inválidas");
      }
      if (!su.session) {
        const { error: siError } = await supabase.auth.signInWithPassword({ email, password });
        if (siError) {
          registerFail();
          setLoading(false);
          return toast.error("Confirme seu e-mail para continuar");
        }
      }
    }
    setLoading(false);
    clearFails();
    onDone();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="a-email">E-mail</Label>
        <Input
          id="a-email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="a-pass">Senha</Label>
        <Input
          id="a-pass"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Verificando..." : "Entrar"}
      </Button>
    </form>
  );
}

/* ---------------- dashboard ---------------- */

function Dashboard() {
  const [tab, setTab] = useState<"mapa" | "chat" | "seguranca" | "loja" | "avaliacoes">("mapa");
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Painel</h1>
          <p className="text-sm text-muted-foreground">Visitantes e atendimentos ao vivo.</p>
        </div>
        <Button variant="outline" onClick={() => void supabase.auth.signOut()}>
          Sair
        </Button>
      </div>

      <div className="mb-4 inline-flex rounded-lg border border-border bg-muted p-1">
        <button
          type="button"
          onClick={() => setTab("mapa")}
          className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
            tab === "mapa" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          Mapa ao vivo
        </button>
        <button
          type="button"
          onClick={() => setTab("chat")}
          className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
            tab === "chat" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          Conversas
        </button>
        <button
          type="button"
          onClick={() => setTab("seguranca")}
          className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
            tab === "seguranca" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          Segurança
        </button>
        <button
          type="button"
          onClick={() => setTab("loja")}
          className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
            tab === "loja" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          Loja
        </button>
        <button
          type="button"
          onClick={() => setTab("avaliacoes")}
          className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
            tab === "avaliacoes" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          Avaliações
        </button>
      </div>

      <Suspense fallback={<div className="text-sm text-muted-foreground">Carregando…</div>}>
        {tab === "mapa" ? (
          <RealtimeMap />
        ) : tab === "chat" ? (
          <AdminChat />
        ) : tab === "seguranca" ? (
          <PanelAccessLog />
        ) : tab === "avaliacoes" ? (
          <ReviewSubmissions />
        ) : (
          <StoreSettings />
        )}
      </Suspense>
    </div>
  );
}
