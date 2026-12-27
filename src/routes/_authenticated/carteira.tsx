import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { ArrowDownLeft, ArrowUpRight, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/hooks/use-session";
import { AssetImage } from "@/components/brand-logo";
import { Empty, ErrorState, Loading, PageTitle, StatusPill } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEPOSIT_STATUS, TX_TYPE, countryName, dateTime, errorMessage, money } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/carteira")({
  head: () => ({ meta: [{ title: "Carteira — SMSJA" }, { name: "description", content: "Saldo, depósitos e histórico de transações." }, { name: "robots", content: "noindex" }] }),
  component: WalletPage,
});

function WalletPage() {
  const { t } = useT();
  const { data: me } = useMe();

  const summary = useQuery({
    queryKey: ["wallet-summary"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("wallet_summary");
      if (error) throw error;
      return data[0] ?? { total_deposits: 0, total_purchases: 0, total_refunds: 0 };
    },
  });
  const txs = useQuery({
    queryKey: ["wallet-transactions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("wallet_transactions").select("id, type, amount, description, created_at").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });
  const deposits = useQuery({
    queryKey: ["my-deposits"],
    queryFn: async () => {
      const { data, error } = await supabase.from("manual_deposits").select("id, method_name, amount, currency, transaction_id, status, rejection_reason, created_at").order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="animate-rise space-y-5">
      <PageTitle title={t("Carteira")} />
      <section className="rounded-3xl bg-brand p-5 text-primary-foreground shadow-glow">
        <p className="text-sm opacity-90">Saldo disponível</p>
        <p className="mt-1 text-4xl font-extrabold tracking-tight">{money(me?.balance ?? 0, me?.currency)}</p>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-background/15 p-3"><p className="opacity-90">Total depositado</p><p className="font-bold">{money(summary.data?.total_deposits ?? 0)}</p></div>
          <div className="rounded-2xl bg-background/15 p-3"><p className="opacity-90">Total em compras</p><p className="font-bold">{money(summary.data?.total_purchases ?? 0)}</p></div>
        </div>
      </section>

      <DepositSection country={me?.profile?.country_code ?? null} />

      <section>
        <h2 className="mb-2 text-lg font-bold">Depósitos enviados</h2>
        {deposits.isLoading ? <Loading /> : deposits.error ? <ErrorState error={deposits.error} /> : deposits.data?.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ainda não enviou depósitos.</p>
        ) : (
          <ul className="space-y-2">
            {deposits.data?.map((d) => {
              const st = DEPOSIT_STATUS[d.status] ?? { label: d.status, tone: "muted" as const };
              return (
                <li key={d.id} className="card-soft grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{d.method_name} · {money(d.amount, d.currency)}</p>
                    <p className="truncate text-xs text-muted-foreground">ID {d.transaction_id} · {dateTime(d.created_at)}</p>
                    {d.rejection_reason ? <p className="text-xs text-destructive">Motivo: {d.rejection_reason}</p> : null}
                  </div>
                  <StatusPill label={st.label} tone={st.tone} />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-lg font-bold">Histórico de transações</h2>
        {txs.isLoading ? <Loading /> : txs.error ? <ErrorState error={txs.error} /> : txs.data?.length === 0 ? (
          <Empty title="Sem transações">As suas transações aparecem aqui.</Empty>
        ) : (
          <ul className="card-soft divide-y divide-border">
            {txs.data?.map((x) => {
              const positive = Number(x.amount) > 0;
              return (
                <li key={x.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
                  <span className={cn("grid h-9 w-9 place-items-center rounded-full", positive ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>
                    {positive ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{TX_TYPE[x.type] ?? x.type}</p>
                    <p className="truncate text-xs text-muted-foreground">{x.description} · {dateTime(x.created_at)}</p>
                  </div>
                  <span className={cn("text-sm font-bold", positive ? "text-success" : "text-foreground")}>{positive ? "+" : ""}{money(x.amount)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function DepositSection({ country }: { country: string | null }) {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [methodId, setMethodId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [txId, setTxId] = useState("");
  const [phone, setPhone] = useState("");
  const [file, setFile] = useState<File | null>(null);

  // The list is filtered on the server by the customer's registered country.
  const methods = useQuery({
    queryKey: ["payment-methods", country],
    queryFn: async () => {
      const { data, error } = await supabase.from("payment_methods").select("*").eq("is_active", true).eq("is_archived", false).order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  const method = methods.data?.find((m) => m.id === methodId) ?? null;

  const submit = useMutation({
    mutationFn: async () => {
      if (!method || !me) throw new Error("METHOD_UNAVAILABLE");
      const parsed = z
        .object({
          amount: z.number().min(Number(method.min_amount), `Mínimo ${money(method.min_amount, method.currency)}`).max(Number(method.max_amount), `Máximo ${money(method.max_amount, method.currency)}`),
          txId: z.string().trim().min(3, "Indique o ID da transação").max(64),
          phone: z.string().trim().regex(/^\+?[0-9 ]{6,20}$/, "Número do remetente inválido"),
        })
        .safeParse({ amount: Number(amount.replace(",", ".")), txId, phone });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Dados inválidos");
      let receiptPath: string | null = null;
      if (file) {
        if (file.size > 5 * 1024 * 1024) throw new Error("O comprovativo não pode ter mais de 5 MB");
        const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
        receiptPath = `${me.id}/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from("receipts").upload(receiptPath, file, { contentType: file.type });
        if (up.error) throw up.error;
      }
      const { error } = await supabase.rpc("submit_manual_deposit", {
        _payment_method_id: method.id,
        _amount: parsed.data.amount,
        _transaction_id: parsed.data.txId,
        _sender_phone: parsed.data.phone,
        ...(receiptPath ? { _receipt_path: receiptPath } : {}),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Depósito enviado. Aguarde a aprovação de um administrador.");
      setAmount(""); setTxId(""); setPhone(""); setFile(null); setMethodId(null);
      qc.invalidateQueries({ queryKey: ["my-deposits"] });
      qc.invalidateQueries({ queryKey: ["notifications-unread"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    submit.mutate();
  }

  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">Depositar</h2>
      {methods.isLoading ? <Loading /> : methods.error ? <ErrorState error={methods.error} onRetry={() => methods.refetch()} /> : methods.data?.length === 0 ? (
        <Empty title="Sem métodos de depósito disponíveis" icon={<Smartphone className="h-6 w-6" />}>
          De momento não há métodos de pagamento ativos para {countryName(country)}. Contacte o suporte se precisar de ajuda.
        </Empty>
      ) : (
        <div className="card-soft p-4">
          <p className="text-sm text-muted-foreground">Escolha o método de pagamento:</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {methods.data?.map((m) => (
              <button key={m.id} type="button" onClick={() => setMethodId(m.id)} aria-pressed={m.id === methodId} className={cn("flex items-center gap-2 rounded-2xl border p-3 text-left text-sm font-bold transition-colors", m.id === methodId ? "border-primary bg-accent" : "border-border hover:bg-muted")}>
                <AssetImage src={m.logo_url} alt="" fallback={m.name} className="h-9 w-9 shrink-0 rounded-xl" />
                <span className="min-w-0 truncate">{m.name}</span>
              </button>
            ))}
          </div>

          {method ? (
            <form onSubmit={onSubmit} className="mt-4 space-y-4">
              <div className="rounded-2xl bg-muted p-4 text-sm">
                <dl className="space-y-1.5">
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Enviar para</dt><dd className="font-mono text-base font-bold">{method.recipient_number}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Titular</dt><dd className="font-semibold">{method.account_holder}</dd></div>
                  {method.ussd_code ? <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Código USSD</dt><dd className="font-mono font-bold">{method.ussd_code}</dd></div> : null}
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Limites</dt><dd className="font-semibold">{money(method.min_amount, method.currency)} – {money(method.max_amount, method.currency)}</dd></div>
                </dl>
                {method.instructions ? <p className="mt-3 whitespace-pre-line border-t border-border pt-3 text-muted-foreground">{method.instructions}</p> : null}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="dep-amount">Valor ({method.currency})</Label>
                  <Input id="dep-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required className="h-11" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dep-tx">ID da transação</Label>
                  <Input id="dep-tx" value={txId} onChange={(e) => setTxId(e.target.value)} required maxLength={64} className="h-11" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dep-phone">Número do remetente</Label>
                  <Input id="dep-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required maxLength={20} className="h-11" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dep-file">Comprovativo (opcional)</Label>
                  <Input id="dep-file" type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="h-11" />
                </div>
              </div>
              <Button type="submit" variant="brand" className="h-12 w-full rounded-full text-base" disabled={submit.isPending}>
                {submit.isPending ? "A enviar…" : "Já paguei"}
              </Button>
              <p className="text-center text-xs text-muted-foreground">O saldo só é creditado depois de um administrador confirmar o pagamento.</p>
            </form>
          ) : null}
        </div>
      )}
    </section>
  );
}
