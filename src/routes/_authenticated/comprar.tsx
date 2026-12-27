import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { Heart, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { purchaseNumberFn } from "@/lib/activations.functions";
import { useMe } from "@/hooks/use-session";
import { AssetImage } from "@/components/brand-logo";
import { Empty, ErrorState, Loading, PageTitle } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { errorMessage, flag, money } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/comprar")({
  head: () => ({ meta: [{ title: "Comprar número — SMSJA" }, { name: "description", content: "Escolha país e serviço e compre um número virtual." }, { name: "robots", content: "noindex" }] }),
  component: BuyPage,
});

type Offer = {
  provider_service_id: string;
  service_id: string;
  name: string;
  category: string;
  icon_url: string | null;
  is_popular: boolean;
  price: number;
  currency: string;
  available_count: number;
};

function BuyPage() {
  const { t, lang } = useT();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: me } = useMe();
  const [countryId, setCountryId] = useState<string | null>(null);
  const [operatorId, setOperatorId] = useState("auto");
  const [countrySearch, setCountrySearch] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"todos" | "populares" | "favoritos">("todos");
  const [category, setCategory] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ offer: Offer; key: string } | null>(null);

  const countries = useQuery({
    queryKey: ["catalog-countries"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("catalog_countries");
      if (error) throw error;
      return data;
    },
  });
  const activeCountry = countryId ?? countries.data?.[0]?.id ?? null;

  const operators = useQuery({
    queryKey: ["catalog-operators", activeCountry],
    enabled: !!activeCountry,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("catalog_operators", { _country_id: activeCountry ?? "" });
      if (error) throw error;
      return data;
    },
  });

  const offers = useQuery({
    queryKey: ["catalog-offers", activeCountry, operatorId],
    enabled: !!activeCountry,
    refetchInterval: 60000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("catalog_offers", {
        _country_id: activeCountry ?? "",
        ...(operatorId !== "auto" ? { _operator_id: operatorId } : {}),
      });
      if (error) throw error;
      return data.map((o) => ({ ...o, price: Number(o.price) })) as Offer[];
    },
  });

  const favorites = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => {
      const { data, error } = await supabase.from("favorite_services").select("service_id");
      if (error) throw error;
      return new Set(data.map((f) => f.service_id));
    },
  });

  const toggleFavorite = useMutation({
    mutationFn: async (serviceId: string) => {
      if (!me) return;
      if (favorites.data?.has(serviceId)) {
        const { error } = await supabase.from("favorite_services").delete().eq("user_id", me.id).eq("service_id", serviceId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("favorite_services").insert({ user_id: me.id, service_id: serviceId });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["favorites"] }),
    onError: (e) => toast.error(errorMessage(e)),
  });

  const purchase = useServerFn(purchaseNumberFn);
  const buy = useMutation({
    mutationFn: async (s: { offer: Offer; key: string }) =>
      purchase({ data: { providerServiceId: s.offer.provider_service_id, expectedPrice: s.offer.price, idempotencyKey: s.key } }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["me"] });
      qc.invalidateQueries({ queryKey: ["catalog-offers"] });
      qc.invalidateQueries({ queryKey: ["activations"] });
      if (res.ok) {
        setSelected(null);
        toast.success("Número comprado");
        navigate({ to: "/ativacoes" });
      } else {
        toast.error(errorMessage(res.code));
        if (res.code !== "INSUFFICIENT_BALANCE") setSelected(null);
      }
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const categories = useMemo(() => [...new Set((offers.data ?? []).map((o) => o.category))].sort(), [offers.data]);
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (offers.data ?? []).filter((o) => {
      if (tab === "populares" && !o.is_popular) return false;
      if (tab === "favoritos" && !favorites.data?.has(o.service_id)) return false;
      if (category && o.category !== category) return false;
      return !q || o.name.toLowerCase().includes(q) || o.category.toLowerCase().includes(q);
    });
  }, [offers.data, search, tab, category, favorites.data]);

  const shownCountries = (countries.data ?? []).filter((c) => {
    const q = countrySearch.trim().toLowerCase();
    return !q || c.name_pt.toLowerCase().includes(q) || c.name_en.toLowerCase().includes(q) || c.iso_code.toLowerCase() === q;
  });

  if (countries.isLoading) return <Loading />;
  if (countries.error) return <ErrorState error={countries.error} onRetry={() => countries.refetch()} />;

  return (
    <div className="animate-rise">
      <PageTitle title={t("Comprar")} subtitle="Escolha o país e o serviço para receber o seu SMS." />

      {countries.data?.length === 0 ? (
        <Empty title="Ainda não há números disponíveis" icon={<Sparkles className="h-6 w-6" />}>
          Os fornecedores de números ainda não estão ligados. Assim que estiverem ativos, os países, serviços e preços reais aparecem aqui.
        </Empty>
      ) : (
        <>
          <section className="card-soft p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="country-search" className="text-xs font-bold uppercase tracking-wide text-muted-foreground">País</label>
                <div className="relative mt-1.5">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="country-search" value={countrySearch} onChange={(e) => setCountrySearch(e.target.value)} placeholder="Procurar país" className="h-11 pl-9" />
                </div>
              </div>
              <div>
                <label htmlFor="operator" className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Operadora</label>
                <Select value={operatorId} onValueChange={setOperatorId}>
                  <SelectTrigger id="operator" className="mt-1.5 h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Automática</SelectItem>
                    {(operators.data ?? []).map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
              {shownCountries.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => { setCountryId(c.id); setOperatorId("auto"); }}
                  aria-pressed={c.id === activeCountry}
                  className={cn("flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition-colors", c.id === activeCountry ? "border-transparent bg-brand text-primary-foreground shadow-glow" : "border-border bg-card hover:bg-accent")}
                >
                  <span className="text-lg leading-none">{flag(c.iso_code)}</span> {lang === "en" && c.name_en ? c.name_en : c.name_pt}
                </button>
              ))}
              {shownCountries.length === 0 ? <p className="py-2 text-sm text-muted-foreground">Nenhum país encontrado.</p> : null}
            </div>
          </section>

          <section className="mt-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Procurar serviço ou categoria" aria-label="Procurar serviço" className="h-12 rounded-full bg-card pl-9" />
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {(["todos", "populares", "favoritos"] as const).map((x) => (
                <button key={x} type="button" onClick={() => setTab(x)} aria-pressed={tab === x} className={cn("shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold capitalize", tab === x ? "bg-foreground text-background" : "bg-card text-muted-foreground")}>
                  {x}
                </button>
              ))}
              {categories.map((c) => (
                <button key={c} type="button" onClick={() => setCategory(category === c ? null : c)} aria-pressed={category === c} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium", category === c ? "border-primary bg-accent text-accent-foreground" : "border-border bg-card text-muted-foreground")}>
                  {c}
                </button>
              ))}
            </div>
          </section>

          <section className="mt-4">
            {offers.isLoading ? <Loading label="A consultar disponibilidade…" /> : offers.error ? <ErrorState error={offers.error} onRetry={() => offers.refetch()} /> : visible.length === 0 ? (
              <Empty title="Nenhum serviço encontrado">Experimente outro país, operadora ou pesquisa.</Empty>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((o) => {
                  const fav = favorites.data?.has(o.service_id) ?? false;
                  return (
                    <li key={o.provider_service_id} className="card-soft grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3 transition-transform hover:-translate-y-0.5">
                      <AssetImage src={o.icon_url} alt="" fallback={o.name} className="h-12 w-12 rounded-2xl" />
                      <div className="min-w-0">
                        <p className="truncate font-bold">{o.name}</p>
                        <p className="text-xs text-muted-foreground">{o.available_count} disponíveis</p>
                        <p className="text-sm font-extrabold text-primary">{money(o.price, o.currency)}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <button type="button" onClick={() => toggleFavorite.mutate(o.service_id)} aria-label={fav ? `Remover ${o.name} dos favoritos` : `Adicionar ${o.name} aos favoritos`} aria-pressed={fav} className="rounded-full p-1.5 text-muted-foreground hover:bg-accent">
                          <Heart className={cn("h-4 w-4", fav && "fill-destructive text-destructive")} />
                        </button>
                        <Button variant="brand" size="sm" className="rounded-full" onClick={() => setSelected({ offer: o, key: crypto.randomUUID() })}>
                          Comprar
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open && !buy.isPending) setSelected(null); }}>
        <DialogContent className="rounded-3xl">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle>Confirmar compra</DialogTitle>
                <DialogDescription>Um número temporário para {selected.offer.name}.</DialogDescription>
              </DialogHeader>
              <dl className="space-y-2 rounded-2xl bg-muted p-4 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Preço</dt><dd className="font-bold">{money(selected.offer.price, selected.offer.currency)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">Saldo atual</dt><dd className="font-bold">{money(me?.balance ?? 0, me?.currency)}</dd></div>
              </dl>
              {(me?.balance ?? 0) < selected.offer.price ? (
                <p className="text-sm text-destructive">Saldo insuficiente. <Link to="/carteira" className="font-semibold underline">Carregar carteira</Link></p>
              ) : (
                <p className="text-xs text-muted-foreground">Use o número apenas para verificações permitidas. Se o fornecedor não entregar o número, nada é cobrado.</p>
              )}
              <DialogFooter>
                <Button variant="outline" className="rounded-full" onClick={() => setSelected(null)} disabled={buy.isPending}>Cancelar</Button>
                <Button variant="brand" className="rounded-full" disabled={buy.isPending || (me?.balance ?? 0) < selected.offer.price} onClick={() => buy.mutate(selected)}>
                  {buy.isPending ? "A comprar…" : "Confirmar compra"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
