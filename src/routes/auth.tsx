import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar ou Cadastrar — Hoverboard Brasil" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/conta" });
    });
  }, [navigate]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <h1 className="mb-6 text-center font-display text-2xl font-bold">Minha conta</h1>
      <Tabs defaultValue="login" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="login">Entrar</TabsTrigger>
          <TabsTrigger value="signup">Criar conta</TabsTrigger>
        </TabsList>
        <TabsContent value="login"><LoginForm /></TabsContent>
        <TabsContent value="signup"><SignupForm /></TabsContent>
      </Tabs>
    </div>
  );
}

function LoginForm() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error(error.message === "Invalid login credentials" ? "E-mail ou senha incorretos" : error.message);
      return;
    }
    toast.success("Bem-vindo de volta!");
    navigate({ to: "/conta" });
  };

  const onReset = async () => {
    if (!email) return toast.error("Informe seu e-mail acima primeiro");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return toast.error(error.message);
    toast.success("E-mail de redefinição enviado");
  };

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <div className="space-y-2">
        <Label htmlFor="login-email">E-mail</Label>
        <Input id="login-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="login-pass">Senha</Label>
        <Input id="login-pass" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Entrando..." : "Entrar"}
      </Button>
      <button type="button" onClick={onReset} className="block w-full text-center text-sm text-muted-foreground hover:text-primary">
        Esqueci minha senha
      </button>
    </form>
  );
}

function SignupForm() {
  const navigate = useNavigate();
  const [data, setData] = useState({
    full_name: "", email: "", password: "", confirm: "",
    cpf: "", phone: "", birth_date: "",
  });
  const [accept, setAccept] = useState(false);
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof data) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setData((d) => ({ ...d, [k]: e.target.value }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (data.password.length < 8) return toast.error("A senha precisa ter ao menos 8 caracteres");
    if (!/[A-Z]/.test(data.password)) return toast.error("A senha precisa ter pelo menos uma letra maiúscula");
    if (!/[^A-Za-z0-9]/.test(data.password)) return toast.error("A senha precisa ter pelo menos um caractere especial");
    if (data.password !== data.confirm) return toast.error("As senhas não coincidem");
    if (!accept) return toast.error("Você precisa aceitar os termos");
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: data.full_name,
          cpf: data.cpf,
          phone: data.phone,
        },
      },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Conta criada com sucesso!");
    navigate({ to: "/conta" });
  };

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <div className="space-y-2">
        <Label htmlFor="su-name">Nome completo</Label>
        <Input id="su-name" required value={data.full_name} onChange={set("full_name")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="su-email">E-mail</Label>
        <Input id="su-email" type="email" required value={data.email} onChange={set("email")} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="su-cpf">CPF</Label>
          <Input id="su-cpf" required value={data.cpf} onChange={set("cpf")} placeholder="000.000.000-00" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="su-phone">Telefone/WhatsApp</Label>
          <Input id="su-phone" required value={data.phone} onChange={set("phone")} placeholder="(11) 99999-9999" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="su-birth">Data de nascimento (opcional)</Label>
        <Input id="su-birth" type="date" value={data.birth_date} onChange={set("birth_date")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="su-pass">Senha (mín. 8 caracteres, 1 maiúscula e 1 caractere especial)</Label>
        <Input id="su-pass" type="password" required value={data.password} onChange={set("password")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="su-pass2">Confirmar senha</Label>
        <Input id="su-pass2" type="password" required value={data.confirm} onChange={set("confirm")} />
      </div>
      <label className="flex items-start gap-2 text-sm text-muted-foreground">
        <Checkbox checked={accept} onCheckedChange={(v) => setAccept(!!v)} className="mt-0.5" />
        <span>
          Li e aceito a{" "}
          <Link to="/pages/$handle" params={{ handle: "politica-de-privacidade" }} className="text-primary hover:underline">
            Política de Privacidade
          </Link>{" "}
          e os{" "}
          <Link to="/pages/$handle" params={{ handle: "termos-de-uso" }} className="text-primary hover:underline">
            Termos de Uso
          </Link>
        </span>
      </label>
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Criando..." : "Criar conta"}
      </Button>
    </form>
  );
}
