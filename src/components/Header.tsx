import { Link, useNavigate } from "@tanstack/react-router";
import { Search, ShoppingCart, Package, User, Menu } from "lucide-react";
import { useCartStore } from "@/stores/cartStore";
import { useState, useEffect, useRef } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
const logoAsset = { url: "/media/logo-hoverboard-natal.png" };
import { useAuth } from "@/hooks/useAuth";

const NAV = [
  { label: "Início", to: "/" },
  { label: '6,5" Polegadas', to: "/collections/6-5-polegadas" },
  { label: '8,5" Off Road', to: "/collections/8-5-polegadas" },
  { label: '10" Polegadas', to: "/collections/10-polegadas" },
  { label: "Triciclo Drift", to: "/collections/triciclo-drift" },
];

export function Header() {
  const items = useCartStore((s) => s.items);
  const openCart = useCartStore((s) => s.setOpen);
  const [mounted, setMounted] = useState(false);
  const prevCount = useRef(0);
  const [badgeAnim, setBadgeAnim] = useState(false);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    if (count > prevCount.current) {
      setBadgeAnim(true);
      const t = setTimeout(() => setBadgeAnim(false), 600);
      return () => clearTimeout(t);
    }
    prevCount.current = count;
  }, [count, mounted]);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-white/90 shadow-[0_1px_3px_rgba(16,24,40,0.04)] backdrop-blur-md lg:border-b-0 lg:bg-navy lg:shadow-none lg:backdrop-blur-none">
      <div className="container-site grid h-16 grid-cols-[auto_1fr_auto] items-center gap-2 lg:flex lg:h-16 lg:gap-6">
        {/* Esquerda: menu hambúrguer (+ logo no desktop) */}
        <div className="flex items-center gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <button
                className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-surface hover:text-accent lg:hidden"
                aria-label="Abrir menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <div className="mb-4 mt-2 flex items-center gap-2">
                <img
                  src={logoAsset.url}
                  alt="Hoverboard Brasil"
                  className="h-7 w-auto object-contain"
                />
              </div>
              <nav className="flex flex-col gap-1">
                {NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="rounded-lg px-3 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface hover:text-accent"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-4 border-t border-border pt-4">
                <Link
                  to="/meus-pedidos"
                  className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface hover:text-accent"
                >
                  <Package className="h-4 w-4 text-primary" />
                  Meus pedidos
                </Link>
                <SheetAccountLink />
              </div>
            </SheetContent>
          </Sheet>

          <Link to="/" className="hidden shrink-0 lg:block" aria-label="Hoverboard Brasil - Início">
            <img
              src={logoAsset.url}
              alt="Hoverboard Brasil"
              className="h-10 w-auto object-contain"
            />
          </Link>
        </div>

        {/* Centro mobile: logo */}
        <Link to="/" className="justify-self-center lg:hidden" aria-label="Hoverboard Brasil - Início">
          <img
            src={logoAsset.url}
            alt="Hoverboard Brasil"
            className="h-9 w-auto object-contain"
          />
        </Link>

        {/* Desktop: navegação em linha */}
        <nav className="hidden items-center gap-5 lg:flex">
          {NAV.filter((i) => i.to !== "/").map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="whitespace-nowrap text-[13px] font-semibold text-white/85 transition-colors hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Centro desktop: busca */}
        <div className="hidden flex-1 lg:flex lg:justify-end">
          <div className="w-full max-w-sm">
            <SearchBar dark />
          </div>
        </div>

        {/* Direita: ações */}
        <div className="flex items-center gap-1 justify-self-end lg:gap-4">
          <div className="hidden lg:block">
            <AccountButton />
          </div>
          <Link
            to="/meus-pedidos"
            className="hidden rounded-md p-2 text-muted-foreground transition-colors hover:bg-surface hover:text-accent lg:hidden"
            aria-label="Meus pedidos"
            title="Meus pedidos"
          >
            <Package className="h-5 w-5" />
          </Link>
          <button
            onClick={() => openCart(true)}
            className="relative rounded-md p-2 text-muted-foreground transition-colors hover:bg-surface hover:text-accent lg:flex lg:items-center lg:gap-2 lg:p-0 lg:text-white/85 lg:hover:bg-transparent lg:hover:text-white"
            aria-label="Abrir carrinho"
          >
            <ShoppingCart className="h-5 w-5 lg:h-4 lg:w-4" />
            <span className="hidden whitespace-nowrap text-[13px] font-semibold lg:inline">
              Carrinho
            </span>
            {mounted && count > 0 && (
              <span
                className={`absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-checkout-green px-1 text-[10px] font-bold text-white transition-transform duration-300 lg:static lg:h-5 lg:min-w-5 ${
                  badgeAnim ? "scale-125" : "scale-100"
                }`}
              >
                {count > 99 ? "99+" : count}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Busca mobile: linha própria abaixo do header */}
      <div className="border-t border-border/60 px-4 py-2 lg:hidden">
        <SearchBar />
      </div>
    </header>
  );
}

function SearchBar({ dark = false }: { dark?: boolean }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        navigate({ to: "/search", search: { q } });
      }}
    >
      <Search
        className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${
          dark ? "text-white/60" : "text-muted-foreground"
        }`}
      />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar hoverboards, acessórios..."
        aria-label="Buscar produtos"
        className={
          dark
            ? "w-full rounded-full border border-white/25 bg-white/10 py-2 pl-10 pr-4 text-sm text-white placeholder:text-white/60 outline-none transition-all focus:border-white/50 focus:bg-white/15"
            : "w-full rounded-full border border-border bg-surface py-2 pl-10 pr-4 text-sm outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
        }
      />
    </form>
  );
}

function SheetAccountLink() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  return (
    <Link
      to={isAuthenticated ? "/conta" : "/auth"}
      className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface hover:text-accent"
    >
      <User className="h-4 w-4 text-primary" />
      {isAuthenticated ? "Minha conta" : "Entrar / Criar conta"}
    </Link>
  );
}

function AccountButton() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="h-9 w-24" />;
  return (
    <Link
      to={isAuthenticated ? "/conta" : "/auth"}
      className="flex items-center gap-2 whitespace-nowrap text-[13px] font-semibold text-white/85 transition-colors hover:text-white"
      aria-label={isAuthenticated ? "Minha conta" : "Entrar"}
    >
      <User className="h-4 w-4" />
      Minha conta
    </Link>
  );
}
