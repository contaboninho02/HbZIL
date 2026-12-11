import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { LogOut, Package, MapPin, UserIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/conta")({
  head: () => ({
    meta: [
      { title: "Minha conta — Hoverboard Brasil" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ContaPage,
});

type Profile = {
  id: string;
  full_name: string | null;
  cpf: string | null;
  phone: string | null;
  birth_date: string | null;
};

type Order = {
  id: string;
  status: string;
  payment_status: string;
  total_cents: number;
  tracking_code: string | null;
  tracking_url: string | null;
  items: unknown;
  created_at: string;
};

type Address = {
  id: string;
  label: string | null;
  recipient: string | null;
  cep: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
  is_default: boolean;
};

function ContaPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  const onLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Você saiu");
    navigate({ to: "/" });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Minha conta</h1>
          <p className="text-sm text-muted-foreground">{email}</p>
        </div>
        <Button variant="outline" onClick={onLogout}>
          <LogOut className="mr-2 h-4 w-4" /> Sair
        </Button>
      </div>

      <Tabs defaultValue="orders">
        <TabsList>
          <TabsTrigger value="orders"><Package className="mr-2 h-4 w-4" />Meus pedidos</TabsTrigger>
          <TabsTrigger value="profile"><UserIcon className="mr-2 h-4 w-4" />Meus dados</TabsTrigger>
          <TabsTrigger value="addresses"><MapPin className="mr-2 h-4 w-4" />Endereços</TabsTrigger>
        </TabsList>
        <TabsContent value="orders" className="mt-6"><OrdersTab /></TabsContent>
        <TabsContent value="profile" className="mt-6"><ProfileTab /></TabsContent>
        <TabsContent value="addresses" className="mt-6"><AddressesTab /></TabsContent>
      </Tabs>
    </div>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    supabase
      .from("orders")
      .select("id,status,payment_status,total_cents,tracking_code,tracking_url,items,created_at")
      .order("created_at", { ascending: false })
      .then(({ data }) => setOrders((data as Order[]) ?? []));
  }, []);

  if (orders === null) return <p className="text-sm text-muted-foreground">Carregando...</p>;
  if (orders.length === 0)
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center">
        <p className="text-sm text-muted-foreground">Você ainda não tem pedidos.</p>
      </div>
    );

  return (
    <div className="space-y-3">
      {orders.map((o) => (
        <div key={o.id} className="rounded-lg border border-border bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs text-muted-foreground">Pedido #{o.id.slice(0, 8)}</div>
              <div className="text-sm font-medium">{new Date(o.created_at).toLocaleDateString("pt-BR")}</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-muted-foreground capitalize">{o.status}</div>
              <div className="font-bold">R$ {(o.total_cents / 100).toFixed(2).replace(".", ",")}</div>
            </div>
          </div>
          {o.tracking_code && (
            <div className="mt-2 text-sm">
              Rastreio: <span className="font-mono">{o.tracking_code}</span>
              {o.tracking_url && (
                <a href={o.tracking_url} target="_blank" rel="noopener noreferrer" className="ml-2 text-primary hover:underline">
                  Acompanhar
                </a>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function ProfileTab() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: p } = await supabase.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
      setProfile((p as Profile) ?? { id: data.user.id, full_name: "", cpf: "", phone: "", birth_date: "" });
    });
  }, []);

  if (!profile) return <p className="text-sm text-muted-foreground">Carregando...</p>;

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("profiles").upsert({
      id: profile.id,
      full_name: profile.full_name,
      cpf: profile.cpf,
      phone: profile.phone,
      birth_date: profile.birth_date || null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Dados atualizados");
  };

  return (
    <form onSubmit={onSave} className="space-y-4 rounded-lg border border-border bg-white p-6">
      <div className="space-y-2">
        <Label>Nome completo</Label>
        <Input value={profile.full_name ?? ""} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>CPF</Label>
          <Input value={profile.cpf ?? ""} onChange={(e) => setProfile({ ...profile, cpf: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label>Telefone</Label>
          <Input value={profile.phone ?? ""} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Data de nascimento</Label>
        <Input type="date" value={profile.birth_date ?? ""} onChange={(e) => setProfile({ ...profile, birth_date: e.target.value })} />
      </div>
      <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
    </form>
  );
}

function AddressesTab() {
  const [list, setList] = useState<Address[] | null>(null);
  const [form, setForm] = useState<Partial<Address>>({});
  const [saving, setSaving] = useState(false);

  const reload = async () => {
    const { data } = await supabase.from("addresses").select("*").order("created_at", { ascending: false });
    setList((data as Address[]) ?? []);
  };
  useEffect(() => { reload(); }, []);

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    setSaving(true);
    const { error } = await supabase.from("addresses").insert({
      user_id: u.user.id,
      label: form.label || "Principal",
      recipient: form.recipient || "",
      cep: form.cep || "",
      street: form.street || "",
      number: form.number || "",
      complement: form.complement || null,
      neighborhood: form.neighborhood || "",
      city: form.city || "",
      state: form.state || "",
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    setForm({});
    toast.success("Endereço adicionado");
    reload();
  };

  const onDelete = async (id: string) => {
    await supabase.from("addresses").delete().eq("id", id);
    reload();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        {(list ?? []).map((a) => (
          <div key={a.id} className="flex items-start justify-between rounded-lg border border-border bg-white p-4">
            <div className="text-sm">
              <div className="font-medium">{a.label || "Endereço"}</div>
              <div className="text-muted-foreground">
                {a.street}, {a.number}{a.complement ? ` - ${a.complement}` : ""} — {a.neighborhood}, {a.city}/{a.state} — {a.cep}
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onDelete(a.id)}>Remover</Button>
          </div>
        ))}
        {list && list.length === 0 && <p className="text-sm text-muted-foreground">Nenhum endereço cadastrado.</p>}
      </div>

      <form onSubmit={onAdd} className="space-y-3 rounded-lg border border-border bg-white p-6">
        <h3 className="font-display font-semibold">Adicionar endereço</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1"><Label>CEP</Label><Input required value={form.cep ?? ""} onChange={(e) => setForm({ ...form, cep: e.target.value })} /></div>
          <div className="space-y-1"><Label>Destinatário</Label><Input value={form.recipient ?? ""} onChange={(e) => setForm({ ...form, recipient: e.target.value })} /></div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2 space-y-1"><Label>Rua</Label><Input required value={form.street ?? ""} onChange={(e) => setForm({ ...form, street: e.target.value })} /></div>
          <div className="space-y-1"><Label>Número</Label><Input required value={form.number ?? ""} onChange={(e) => setForm({ ...form, number: e.target.value })} /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1"><Label>Complemento</Label><Input value={form.complement ?? ""} onChange={(e) => setForm({ ...form, complement: e.target.value })} /></div>
          <div className="space-y-1"><Label>Bairro</Label><Input required value={form.neighborhood ?? ""} onChange={(e) => setForm({ ...form, neighborhood: e.target.value })} /></div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2 space-y-1"><Label>Cidade</Label><Input required value={form.city ?? ""} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div className="space-y-1"><Label>UF</Label><Input required maxLength={2} value={form.state ?? ""} onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })} /></div>
        </div>
        <Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Adicionar"}</Button>
      </form>
    </div>
  );
}
