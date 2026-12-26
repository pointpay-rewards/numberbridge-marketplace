import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Bell, LifeBuoy, ListChecks, LogOut, ShieldCheck, ShoppingBag, User, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { useMe, useUnreadCount } from "@/hooks/use-session";
import { useT } from "@/lib/i18n";
import { money } from "@/lib/format";

const NAV = [
  { to: "/comprar", label: "Comprar", icon: ShoppingBag },
  { to: "/ativacoes", label: "Ativações", icon: ListChecks },
  { to: "/carteira", label: "Carteira", icon: Wallet },
  { to: "/suporte", label: "Suporte", icon: LifeBuoy },
  { to: "/conta", label: "Conta", icon: User },
] as const;

export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useT();
  const { data: me } = useMe();
  const { data: unread } = useUnreadCount(me?.id);
  const signOut = useSignOut();

  return (
    <div className="min-h-screen bg-soft pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-2.5">
          <Link to="/comprar" className="min-w-0">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-1.5">
            <Link to="/carteira" className="rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-glow" aria-label={t("Carteira")}>
              {money(me?.balance ?? 0, me?.currency)}
            </Link>
            <Button asChild variant="ghost" size="icon" className="relative rounded-full">
              <Link to="/notificacoes" aria-label={t("Notificações")}>
                <Bell />
                {unread ? (
                  <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                    {unread > 9 ? "9+" : unread}
                  </span>
                ) : null}
              </Link>
            </Button>
            <Button variant="ghost" size="icon" className="hidden rounded-full md:inline-flex" onClick={signOut} aria-label={t("Sair")}>
              <LogOut />
            </Button>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-5xl gap-1 px-4 pb-2 md:flex" aria-label="Principal">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent data-[status=active]:bg-accent data-[status=active]:text-accent-foreground">
              <n.icon className="h-4 w-4" /> {t(n.label)}
            </Link>
          ))}
          {me?.isAdmin ? (
            <Link to="/admin" className="ml-auto inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-primary hover:bg-accent data-[status=active]:bg-accent">
              <ShieldCheck className="h-4 w-4" /> Administração
            </Link>
          ) : null}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5">
        {me?.isAdmin ? (
          <Link to="/admin" className="mb-4 flex items-center justify-center gap-2 rounded-full bg-card py-2 text-sm font-semibold text-primary shadow-soft md:hidden">
            <ShieldCheck className="h-4 w-4" /> Administração
          </Link>
        ) : null}
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur-md md:hidden" aria-label="Principal">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold text-muted-foreground data-[status=active]:text-primary">
              <n.icon className="h-5 w-5" />
              {t(n.label)}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
