import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova palavra-passe — SMSJA" },
      { name: "description", content: "Defina uma nova palavra-passe para a sua conta SMSJA." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Nova palavra-passe — SMSJA" },
      { property: "og:description", content: "Defina uma nova palavra-passe para a sua conta SMSJA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const isRecovery = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    supabase.auth.getSession().then(({ data: s }) => {
      if (s.session && isRecovery) setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) return toast.error("A palavra-passe precisa de pelo menos 8 caracteres");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Palavra-passe atualizada");
    navigate({ to: "/comprar", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-soft px-4 py-8">
      <BrandLogo />
      <div className="card-soft mt-8 w-full max-w-md p-6">
        <h1 className="text-2xl font-extrabold tracking-tight">Nova palavra-passe</h1>
        {ready ? (
          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="np">Nova palavra-passe</Label>
              <Input id="np" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} maxLength={72} required autoComplete="new-password" className="h-11" />
            </div>
            <Button type="submit" variant="brand" className="h-11 w-full rounded-full" disabled={busy}>
              {busy ? "Aguarde…" : "Guardar"}
            </Button>
          </form>
        ) : (
          <div className="mt-4 space-y-3 text-sm text-muted-foreground">
            <p>Abra esta página a partir do link que enviámos para o seu email.</p>
            <Link to="/auth" search={{ modo: "recuperar" }} className="font-semibold text-primary hover:underline">Pedir novo link</Link>
          </div>
        )}
      </div>
    </div>
  );
}
