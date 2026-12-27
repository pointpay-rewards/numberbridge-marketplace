import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cancelActivation, providerSetupStatus, purchaseNumber, refreshActivations, syncProvider } from "./activations.server";

export const purchaseNumberFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ providerServiceId: z.string().uuid(), expectedPrice: z.number().positive().max(1_000_000), idempotencyKey: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data, context }) => purchaseNumber(context.userId, data.providerServiceId, data.expectedPrice, data.idempotencyKey));

export const refreshActivationsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => refreshActivations(context.userId));

export const cancelActivationFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ activationId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => cancelActivation(context.userId, data.activationId));

export const syncProviderFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ providerId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) return { ok: false, code: "FORBIDDEN" };
    return syncProvider(data.providerId);
  });

export const providerSetupStatusFn = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) return { adapters: [], providers: [] };
    return providerSetupStatus();
  });
