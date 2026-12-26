import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { MailCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { countryOptions, flag } from "@/lib/format";

type Mode = "entrar" | "registo" | "recuperar";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { modo?: Mode } => {
    const m = s["modo"];
    return m === "registo" || m === "recuperar" ? { modo: m } : {};
  },
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta — SMSJA" },
      { name: "description", content: "Entre na sua conta SMSJA ou registe-se para comprar números virtuais." },
      { property: "og:title", content: "Entrar ou criar conta — SMSJA" },
      { property: "og:description", content: "Entre na sua conta SMSJA ou registe-se para comprar números virtuais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const registerSchema = z.object({
  name: z.string().trim().min(2, "Indique o seu nome").max(100),
  email: z.string().trim().email("Email inválido").max(255),
  password: z.string().min(8, "A palavra-passe precisa de pelo menos 8 caracteres").max(72),
  country: z.string().length(2, "Escolha o seu país"),
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const mode: Mode = search.modo ?? "entrar";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState("MZ");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<null | "confirm" | "reset">(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/comprar", replace: true });
    });
  }, [navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
          toast.error(error.message.includes("Email not confirmed") ? "Confirme o seu email antes de entrar." : "Email ou palavra-passe incorretos.");
          return;
        }
        navigate({ to: "/comprar", replace: true });
      } else if (mode === "registo") {
        const parsed = registerSchema.safeParse({ name, email, password, country });
        if (!parsed.success) {
          toast.error(parsed.error.issues[0]?.message ?? "Dados inválidos");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: parsed.data.name, country_code: parsed.data.country },
          },
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        if (data.session) navigate({ to: "/comprar", replace: true });
        else setSent("confirm");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        setSent("reset");
      }
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<Mode, string> = { entrar: "Entrar", registo: "Criar conta", recuperar: "Recuperar palavra-passe" };

  return (
    <div className="flex min-h-screen flex-col items-center bg-soft px-4 py-8">
      <Link to="/" aria-label="Início">
        <BrandLogo />
      </Link>
      <div className="card-soft animate-rise mt-8 w-full max-w-md p-6">
        {sent ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <MailCheck className="h-10 w-10 text-primary" />
            <h1 className="text-xl font-bold">Verifique o seu email</h1>
            <p className="text-sm text-muted-foreground">
              {sent === "confirm"
                ? "Enviámos um link de confirmação. Abra-o para ativar a conta e depois entre."
                : "Se existir uma conta com esse email, enviámos um link para definir nova palavra-passe."}
            </p>
            <Button asChild variant="outline" className="mt-2 rounded-full" onClick={() => setSent(null)}>
              <Link to="/auth">Voltar a entrar</Link>
            </Button>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-extrabold tracking-tight">{titles[mode]}</h1>
            <form onSubmit={onSubmit} className="mt-5 space-y-4">
              {mode === "registo" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="name">Nome</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={100} className="h-11" />
                </div>
              ) : null}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required maxLength={255} className="h-11" />
              </div>
              {mode !== "recuperar" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="password">Palavra-passe</Label>
                  <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "entrar" ? "current-password" : "new-password"} required minLength={mode === "registo" ? 8 : 1} maxLength={72} className="h-11" />
                </div>
              ) : null}
              {mode === "registo" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="country">País</Label>
                  <Select value={country} onValueChange={setCountry}>
                    <SelectTrigger id="country" className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {countryOptions().map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                          {flag(c.code)} {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">O país define os métodos de depósito disponíveis.</p>
                </div>
              ) : null}
              <Button type="submit" variant="brand" className="h-11 w-full rounded-full" disabled={busy}>
                {busy ? "Aguarde…" : mode === "entrar" ? "Entrar" : mode === "registo" ? "Criar conta" : "Enviar link"}
              </Button>
            </form>
            <div className="mt-5 flex flex-col items-center gap-2 text-sm">
              {mode === "entrar" ? (
                <>
                  <Link to="/auth" search={{ modo: "recuperar" }} className="text-primary hover:underline">Esqueci a palavra-passe</Link>
                  <span className="text-muted-foreground">
                    Ainda não tem conta? <Link to="/auth" search={{ modo: "registo" }} className="font-semibold text-primary hover:underline">Criar conta</Link>
                  </span>
                </>
              ) : (
                <Link to="/auth" className="font-semibold text-primary hover:underline">Já tenho conta — entrar</Link>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
