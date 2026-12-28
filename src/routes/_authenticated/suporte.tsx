import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { LifeBuoy, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useBrand, useMe } from "@/hooks/use-session";
import { TicketThread } from "@/components/ticket-thread";
import { Empty, ErrorState, Loading, PageTitle, StatusPill } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TICKET_STATUS, dateTime, errorMessage } from "@/lib/format";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/suporte")({
  head: () => ({ meta: [{ title: "Suporte — SMSJA" }, { name: "description", content: "Fale com o suporte SMSJA." }, { name: "robots", content: "noindex" }] }),
  component: SupportPage,
});

function SupportPage() {
  const { t } = useT();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data: brand } = useBrand();
  const [creating, setCreating] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const tickets = useQuery({
    queryKey: ["tickets", "mine"],
    queryFn: async () => {
      const { data, error } = await supabase.from("support_tickets").select("id, subject, status, updated_at").order("updated_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });
  const open = tickets.data?.find((x) => x.id === openId) ?? null;

  const create = useMutation({
    mutationFn: async () => {
      if (!me) return;
      if (subject.trim().length < 3 || !message.trim()) throw new Error("Preencha o assunto e a mensagem");
      const { data, error } = await supabase.from("support_tickets").insert({ user_id: me.id, subject: subject.trim().slice(0, 150) }).select("id").single();
      if (error) throw error;
      const m = await supabase.from("support_messages").insert({ ticket_id: data.id, sender_id: me.id, body: message.trim().slice(0, 4000) });
      if (m.error) throw m.error;
    },
    onSuccess: () => {
      toast.success("Pedido enviado");
      setCreating(false); setSubject(""); setMessage("");
      qc.invalidateQueries({ queryKey: ["tickets"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    create.mutate();
  }

  return (
    <div className="animate-rise">
      <PageTitle title={t("Suporte")} subtitle="Estamos aqui para ajudar." action={<Button variant="brand" className="rounded-full" onClick={() => setCreating(true)}><Plus /> Novo pedido</Button>} />
      {brand?.supportEmail || brand?.supportWhatsapp ? (
        <p className="mb-3 text-sm text-muted-foreground">
          {brand.supportEmail ? <>Email: <a className="font-semibold text-primary" href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a> </> : null}
          {brand.supportWhatsapp ? <>· WhatsApp: <span className="font-semibold text-foreground">{brand.supportWhatsapp}</span></> : null}
        </p>
      ) : null}
      {tickets.isLoading ? <Loading /> : tickets.error ? <ErrorState error={tickets.error} onRetry={() => tickets.refetch()} /> : tickets.data?.length === 0 ? (
        <Empty title="Sem pedidos de suporte" icon={<LifeBuoy className="h-6 w-6" />}>Crie um pedido e a nossa equipa responde aqui.</Empty>
      ) : (
        <ul className="space-y-2">
          {tickets.data?.map((x) => {
            const st = TICKET_STATUS[x.status] ?? { label: x.status, tone: "muted" as const };
            return (
              <li key={x.id}>
                <button type="button" onClick={() => setOpenId(x.id)} className="card-soft grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 text-left hover:bg-accent/40">
                  <span className="min-w-0"><span className="block truncate font-semibold">{x.subject}</span><span className="text-xs text-muted-foreground">{dateTime(x.updated_at)}</span></span>
                  <StatusPill label={st.label} tone={st.tone} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>Novo pedido de suporte</DialogTitle><DialogDescription>Descreva o problema com o máximo de detalhe.</DialogDescription></DialogHeader>
          <form onSubmit={onSubmit} className="space-y-3">
            <div className="space-y-1.5"><Label htmlFor="t-subject">Assunto</Label><Input id="t-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} required className="h-11" /></div>
            <div className="space-y-1.5"><Label htmlFor="t-message">Mensagem</Label><Textarea id="t-message" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={4000} rows={4} required /></div>
            <Button type="submit" variant="brand" className="h-11 w-full rounded-full" disabled={create.isPending}>{create.isPending ? "A enviar…" : "Enviar pedido"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!open} onOpenChange={(o) => { if (!o) setOpenId(null); }}>
        <DialogContent className="rounded-3xl">
          {open && me ? (
            <>
              <DialogHeader><DialogTitle>{open.subject}</DialogTitle><DialogDescription>{TICKET_STATUS[open.status]?.label}</DialogDescription></DialogHeader>
              <TicketThread ticketId={open.id} userId={me.id} asAdmin={false} closed={open.status === "closed"} />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
