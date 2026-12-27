import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect } from "react";
import { MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cancelActivationFn, refreshActivationsFn } from "@/lib/activations.functions";
import { AssetImage } from "@/components/brand-logo";
import { CopyButton, Empty, ErrorState, Loading, PageTitle, StatusPill } from "@/components/states";
import { Button } from "@/components/ui/button";
import { ACTIVATION_STATUS, dateTime, errorMessage, flag, money } from "@/lib/format";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/ativacoes")({
  head: () => ({ meta: [{ title: "Ativações — SMSJA" }, { name: "description", content: "Os seus números comprados e SMS recebidos." }, { name: "robots", content: "noindex" }] }),
  component: ActivationsPage,
});

const ACTIVE = ["pending", "waiting_sms", "sms_received"];

function ActivationsPage() {
  const { t } = useT();
  const qc = useQueryClient();
  const refresh = useServerFn(refreshActivationsFn);
  const cancel = useServerFn(cancelActivationFn);

  const list = useQuery({
    queryKey: ["activations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("activations")
        .select("id, phone_number, price, currency, status, otp_code, expires_at, created_at, refunded_at, provider_name, services(name, icon_url), countries(name_pt, iso_code), sms_messages(id, body, code, sender, received_at)")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const hasActive = (list.data ?? []).some((a) => ACTIVE.includes(a.status));

  // While something is active, ask the provider for news every few seconds.
  useEffect(() => {
    if (!hasActive) return;
    let stop = false;
    const tick = async () => {
      try {
        await refresh();
        if (!stop) {
          qc.invalidateQueries({ queryKey: ["activations"] });
          qc.invalidateQueries({ queryKey: ["me"] });
        }
      } catch {
        /* retried on the next tick */
      }
    };
    tick();
    const id = window.setInterval(tick, 8000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [hasActive, refresh, qc]);

  const cancelMut = useMutation({
    mutationFn: (activationId: string) => cancel({ data: { activationId } }),
    onSuccess: (res) => {
      if (res.ok) toast.success("Ativação cancelada");
      else toast.error(errorMessage(res.code));
      qc.invalidateQueries({ queryKey: ["activations"] });
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (list.isLoading) return <Loading />;
  if (list.error) return <ErrorState error={list.error} onRetry={() => list.refetch()} />;

  return (
    <div className="animate-rise">
      <PageTitle title={t("Ativações")} subtitle={hasActive ? "A atualizar automaticamente…" : "Histórico dos seus números."} />
      {list.data?.length === 0 ? (
        <Empty title="Ainda não comprou nenhum número" icon={<MessageSquare className="h-6 w-6" />}>
          <Button asChild variant="brand" className="mt-2 rounded-full"><Link to="/comprar">Comprar número</Link></Button>
        </Empty>
      ) : (
        <ul className="space-y-3">
          {list.data?.map((a) => {
            const st = ACTIVATION_STATUS[a.status] ?? { label: a.status, tone: "muted" as const };
            return (
              <li key={a.id} className="card-soft p-4">
                <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                  <AssetImage src={a.services?.icon_url} alt="" fallback={a.services?.name ?? "?"} className="h-11 w-11 rounded-2xl" />
                  <div className="min-w-0">
                    <p className="truncate font-bold">{a.services?.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{flag(a.countries?.iso_code)} {a.countries?.name_pt} · {a.provider_name || "—"}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusPill label={st.label} tone={st.tone} />
                    {a.refunded_at ? <StatusPill label="Reembolsada" tone="bad" /> : null}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted px-3 py-2.5">
                  <span className="font-mono text-lg font-bold tracking-wide">{a.phone_number ?? "—"}</span>
                  {a.phone_number ? <CopyButton value={a.phone_number} label="Copiar número" /> : null}
                </div>

                {a.otp_code ? (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-accent px-3 py-2.5">
                    <span><span className="block text-[11px] font-bold uppercase text-muted-foreground">Código</span><span className="font-mono text-2xl font-extrabold tracking-widest text-primary">{a.otp_code}</span></span>
                    <CopyButton value={a.otp_code} label="Copiar código" />
                  </div>
                ) : null}

                {a.sms_messages.length > 0 ? (
                  <ul className="mt-2 space-y-1.5">
                    {a.sms_messages.map((m) => (
                      <li key={m.id} className="rounded-xl border border-border px-3 py-2 text-sm">
                        <p className="break-words">{m.body}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{m.sender ? `${m.sender} · ` : ""}{dateTime(m.received_at)}</p>
                      </li>
                    ))}
                  </ul>
                ) : a.status === "waiting_sms" ? (
                  <p className="mt-2 text-sm text-muted-foreground">À espera do SMS…</p>
                ) : null}

                <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div><dt className="text-muted-foreground">Preço</dt><dd className="font-semibold">{money(a.price, a.currency)}</dd></div>
                  <div><dt className="text-muted-foreground">Comprado</dt><dd className="font-semibold">{dateTime(a.created_at)}</dd></div>
                  <div><dt className="text-muted-foreground">Expira</dt><dd className="font-semibold">{dateTime(a.expires_at)}</dd></div>
                </dl>

                {a.status === "waiting_sms" ? (
                  <Button variant="outline" size="sm" className="mt-3 rounded-full" disabled={cancelMut.isPending} onClick={() => cancelMut.mutate(a.id)}>
                    Cancelar ativação
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
