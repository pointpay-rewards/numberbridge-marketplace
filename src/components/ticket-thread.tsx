import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Loading } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { dateTime, errorMessage } from "@/lib/format";
import { cn } from "@/lib/utils";

export function TicketThread({ ticketId, userId, asAdmin, closed }: { ticketId: string; userId: string; asAdmin: boolean; closed: boolean }) {
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const messages = useQuery({
    queryKey: ["ticket-messages", ticketId],
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await supabase.from("support_messages").select("id, body, is_admin, created_at").eq("ticket_id", ticketId).order("created_at");
      if (error) throw error;
      return data;
    },
  });
  const send = useMutation({
    mutationFn: async () => {
      const text = body.trim();
      if (!text) return;
      const { error } = await supabase.from("support_messages").insert({ ticket_id: ticketId, sender_id: userId, is_admin: asAdmin, body: text.slice(0, 4000) });
      if (error) throw error;
    },
    onSuccess: () => {
      setBody("");
      qc.invalidateQueries({ queryKey: ["ticket-messages", ticketId] });
      qc.invalidateQueries({ queryKey: ["tickets"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send.mutate();
  }
  return (
    <div>
      {messages.isLoading ? <Loading /> : (
        <ul className="max-h-[45vh] space-y-2 overflow-y-auto pr-1">
          {messages.data?.map((m) => {
            const mine = m.is_admin === asAdmin;
            return (
              <li key={m.id} className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm", mine ? "ml-auto bg-brand text-primary-foreground" : "bg-muted")}>
                <p className="whitespace-pre-line break-words">{m.body}</p>
                <p className="mt-1 text-[10px] opacity-80">{m.is_admin ? "Suporte" : "Cliente"} · {dateTime(m.created_at)}</p>
              </li>
            );
          })}
        </ul>
      )}
      {closed && !asAdmin ? <p className="mt-3 text-sm text-muted-foreground">Este pedido está fechado.</p> : (
        <form onSubmit={onSubmit} className="mt-3 flex items-end gap-2">
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Escreva a sua mensagem" aria-label="Mensagem" rows={2} maxLength={4000} className="min-h-0 flex-1" />
          <Button type="submit" variant="brand" size="icon-lg" className="rounded-full" disabled={send.isPending || !body.trim()} aria-label="Enviar"><Send /></Button>
        </form>
      )}
    </div>
  );
}
