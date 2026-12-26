import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { Ban } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell, useSignOut } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-session";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { data: me } = useMe();
  const signOut = useSignOut();
  if (me?.profile?.is_suspended) {
    return (
      <div className="grid min-h-screen place-items-center bg-soft px-4">
        <div className="card-soft max-w-sm p-6 text-center">
          <Ban className="mx-auto h-10 w-10 text-destructive" />
          <h1 className="mt-3 text-xl font-bold">Conta suspensa</h1>
          <p className="mt-2 text-sm text-muted-foreground">A sua conta foi suspensa por um administrador. Contacte o suporte para mais informações.</p>
          <Button variant="outline" className="mt-4 rounded-full" onClick={signOut}>Sair</Button>
        </div>
      </div>
    );
  }
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
