import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const [p, w, r] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("wallets").select("balance, currency").eq("user_id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      if (p.error) throw p.error;
      return {
        id: user.id,
        email: user.email ?? "",
        profile: p.data,
        balance: Number(w.data?.balance ?? 0),
        currency: w.data?.currency ?? "MZN",
        isAdmin: (r.data ?? []).some((x) => x.role === "admin"),
      };
    },
    refetchInterval: 30000,
  });
}

export function useBrand() {
  return useQuery({
    queryKey: ["brand"],
    queryFn: async () => {
      const { data } = await supabase.from("app_settings").select("*").maybeSingle();
      return {
        name: data?.brand_name ?? "SMSJA",
        logo: data?.logo_url ?? null,
        supportEmail: data?.support_email ?? null,
        supportWhatsapp: data?.support_whatsapp ?? null,
      };
    },
    staleTime: 5 * 60 * 1000,
  });
}

/** Resolves a stored image reference: a full URL is used as is, a stored file path gets a temporary link. */
export function useAssetUrl(ref: string | null | undefined) {
  return useQuery({
    queryKey: ["asset", ref],
    enabled: !!ref,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      if (!ref) return null;
      if (/^https?:\/\//.test(ref)) return ref;
      const { data } = await supabase.storage.from("brand-assets").createSignedUrl(ref, 3600);
      return data?.signedUrl ?? null;
    },
  });
}

export function useUnreadCount(userId: string | undefined) {
  return useQuery({
    queryKey: ["notifications-unread", userId],
    enabled: !!userId,
    refetchInterval: 20000,
    queryFn: async () => {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .is("read_at", null);
      return count ?? 0;
    },
  });
}
