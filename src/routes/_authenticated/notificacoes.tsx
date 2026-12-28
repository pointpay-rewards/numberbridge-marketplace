import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Empty, ErrorState, Loading, PageTitle } from "@/components/states";
import { Button } from "@/components/ui/button";
import { dateTime } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/notificacoes")({
  head: () => ({ meta: [{ title: "Notificações — SMSJA" }, { name: "description", content: "As suas notificações." }, { name: "robots", content: "noindex" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { t } = useT();
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["notifications"],
    refetchInterval: 20000,
    queryFn: async () => {
      const { data, error } = await supabase.from("notifications").select("id, title, body, read_at, created_at").order("created_at", { ascending: false }).limit(60);
      if (error) throw error;
      return data;
    },
  });
  const markAll = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["notifications-unread"] });
    },
  });
  const hasUnread = (list.data ?? []).some((n) => !n.read_at);

  return (
    <div className="animate-rise">
      <PageTitle title={t("Notificações")} action={hasUnread ? <Button variant="outline" size="sm" className="rounded-full" onClick={() => markAll.mutate()} disabled={markAll.isPending}>Marcar como lidas</Button> : undefined} />
      {list.isLoading ? <Loading /> : list.error ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : list.data?.length === 0 ? (
        <Empty title="Sem notificações" icon={<Bell className="h-6 w-6" />}>Avisamos aqui sobre compras, SMS, depósitos e reembolsos.</Empty>
      ) : (
        <ul className="space-y-2">
          {list.data?.map((n) => (
            <li key={n.id} className={cn("card-soft p-3", !n.read_at && "border-primary/40 bg-accent/40")}>
              <p className="font-semibold">{n.title}</p>
              {n.body ? <p className="text-sm text-muted-foreground">{n.body}</p> : null}
              <p className="mt-1 text-[11px] text-muted-foreground">{dateTime(n.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
