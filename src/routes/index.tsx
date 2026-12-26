import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Smartphone, Wallet, Zap } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SMSJA — Números virtuais para receber SMS" },
      { name: "description", content: "Compre números virtuais temporários, receba o código de verificação por SMS no site e pague com E-Mola, M-Pesa ou M-Kesh." },
      { property: "og:title", content: "SMSJA — Números virtuais para receber SMS" },
      { property: "og:description", content: "Números temporários para verificação por SMS, com carteira e depósitos por dinheiro móvel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  { icon: Smartphone, title: "Números temporários", text: "Escolha o país e o serviço e receba um número para a sua verificação." },
  { icon: Zap, title: "SMS no site", text: "O código de verificação aparece na sua página de ativações, pronto a copiar." },
  { icon: Wallet, title: "Carteira em meticais", text: "Carregue a carteira por dinheiro móvel e pague só pelo que usar." },
  { icon: ShieldCheck, title: "Uso responsável", text: "Apenas para verificações permitidas por lei e pelos termos de cada serviço." },
];

function Index() {
  return (
    <div className="min-h-screen bg-soft">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <BrandLogo />
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/auth">Entrar</Link>
        </Button>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-16">
        <section className="animate-rise pt-10 text-center sm:pt-20">
          <span className="inline-flex rounded-full bg-card px-3 py-1 text-xs font-semibold text-primary shadow-soft">
            Números virtuais · SMS · OTP
          </span>
          <h1 className="mx-auto mt-5 max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            Receba códigos SMS num <span className="text-brand">número virtual</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
            Compre um número temporário, use-o na verificação e veja o código chegar aqui, em segundos.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild variant="brand" size="lg" className="h-12 w-full rounded-full px-8 text-base sm:w-auto">
              <Link to="/auth" search={{ modo: "registo" }}>Criar conta grátis</Link>
            </Button>
            <Button asChild variant="ghost" size="lg" className="h-12 rounded-full">
              <Link to="/auth">Já tenho conta</Link>
            </Button>
          </div>
        </section>
        <section className="mt-14 grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f, i) => (
            <article key={f.title} className="card-soft animate-rise p-5" style={{ animationDelay: `${i * 70}ms` }}>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent text-primary">
                <f.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-3 font-bold">{f.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </article>
          ))}
        </section>
        <p className="mt-10 text-center text-xs text-muted-foreground">
          Não é permitido usar o serviço para contas financeiras, identificação governamental, acesso a contas de terceiros ou outros usos proibidos.
        </p>
      </main>
    </div>
  );
}
