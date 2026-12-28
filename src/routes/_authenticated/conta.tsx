import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { ChevronRight, LifeBuoy, ListChecks, LogOut, Wallet } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-session";
import { useSignOut } from "@/components/app-shell";
import { CopyButton, Loading, PageTitle } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { countryName, dateTime, errorMessage, flag, money } from "@/lib/format";
import { useT, type Lang } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/conta")({
  head: () => ({ meta: [{ title: "Conta — SMSJA" }, { name: "description", content: "Os seus dados e definições." }, { name: "robots", content: "noindex" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { t, setLang } = useT();
  const qc = useQueryClient();
  const { data: me, isLoading } = useMe();
  const signOut = useSignOut();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [language, setLanguage] = useState<Lang>("pt");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");

  useEffect(() => {
    if (!me?.profile) return;
    setName(me.profile.full_name);
    setPhone(me.profile.phone ?? "");
    setLanguage(me.profile.language === "en" ? "en" : "pt");
  }, [me?.profile]);

  const save = useMutation({
    mutationFn: async () => {
      if (!me) return;
      if (name.trim().length < 2) throw new Error("Indique o seu nome");
      const { error } = await supabase.from("profiles").update({ full_name: name.trim().slice(0, 120), phone: phone.trim().slice(0, 20) || null, language }).eq("id", me.id);
      if (error) throw error;
    },
    onSuccess: () => {
      setLang(language);
      toast.success("Dados guardados");
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const changePassword = useMutation({
    mutationFn: async () => {
      if (next.length < 8) throw new Error("A nova palavra-passe precisa de pelo menos 8 caracteres");
      const { error } = await supabase.auth.updateUser({ password: next, current_password: current } as Parameters<typeof supabase.auth.updateUser>[0]);
      if (error) throw error;
    },
    onSuccess: () => {
      setCurrent(""); setNext("");
      toast.success("Palavra-passe alterada");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (isLoading || !me) return <Loading />;
  const links = [
    { to: "/carteira", label: "Histórico de transações", icon: Wallet },
    { to: "/ativacoes", label: "Histórico de compras", icon: ListChecks },
    { to: "/suporte", label: "Contactar o suporte", icon: LifeBuoy },
  ] as const;

  return (
    <div className="animate-rise space-y-5">
      <PageTitle title={t("Conta")} />
      <section className="card-soft p-4">
        <p className="text-lg font-bold">{me.profile?.full_name || "—"}</p>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Email</dt><dd className="min-w-0 truncate font-semibold">{me.email}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">País</dt><dd className="font-semibold">{flag(me.profile?.country_code)} {countryName(me.profile?.country_code)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Saldo</dt><dd className="font-semibold">{money(me.balance, me.currency)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Registo</dt><dd className="font-semibold">{dateTime(me.profile?.created_at)}</dd></div>
        </dl>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted px-3 py-2">
          <span className="min-w-0"><span className="block text-[11px] font-bold uppercase text-muted-foreground">UID</span><span className="block truncate font-mono text-xs">{me.id}</span></span>
          <CopyButton value={me.id} label="Copiar" />
        </div>
      </section>

      <nav className="card-soft divide-y divide-border" aria-label="Atalhos">
        {links.map((l) => (
          <Link key={l.to} to={l.to} className="flex items-center gap-3 p-3.5 text-sm font-semibold hover:bg-accent/40">
            <l.icon className="h-4 w-4 text-primary" /> <span className="flex-1">{l.label}</span> <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        ))}
      </nav>

      <section className="card-soft p-4">
        <h2 className="font-bold">Definições da conta</h2>
        <form className="mt-3 space-y-3" onSubmit={(e: FormEvent) => { e.preventDefault(); save.mutate(); }}>
          <div className="space-y-1.5"><Label htmlFor="acc-name">Nome</Label><Input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className="h-11" /></div>
          <div className="space-y-1.5"><Label htmlFor="acc-phone">Telefone</Label><Input id="acc-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} className="h-11" /></div>
          <div className="space-y-1.5">
            <Label htmlFor="acc-lang">Idioma</Label>
            <Select value={language} onValueChange={(v) => setLanguage(v === "en" ? "en" : "pt")}>
              <SelectTrigger id="acc-lang" className="h-11"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="pt">Português</SelectItem><SelectItem value="en">English (em preparação)</SelectItem></SelectContent>
            </Select>
          </div>
          <Button type="submit" variant="brand" className="rounded-full" disabled={save.isPending}>{save.isPending ? "A guardar…" : "Guardar"}</Button>
        </form>
      </section>

      <section className="card-soft p-4">
        <h2 className="font-bold">Alterar palavra-passe</h2>
        <form className="mt-3 space-y-3" onSubmit={(e: FormEvent) => { e.preventDefault(); changePassword.mutate(); }}>
          <div className="space-y-1.5"><Label htmlFor="pw-cur">Palavra-passe atual</Label><Input id="pw-cur" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required className="h-11" /></div>
          <div className="space-y-1.5"><Label htmlFor="pw-new">Nova palavra-passe</Label><Input id="pw-new" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" minLength={8} maxLength={72} required className="h-11" /></div>
          <Button type="submit" variant="outline" className="rounded-full" disabled={changePassword.isPending}>Alterar</Button>
        </form>
      </section>

      <Button variant="outline" className="h-11 w-full rounded-full text-destructive" onClick={signOut}><LogOut /> {t("Sair")}</Button>
    </div>
  );
}
