import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getAdapter, listAdapters } from "./providers/registry.server";
import type { ProviderAdapter, ProviderContext, StatusResult } from "./providers/types";
import type { Json } from "@/integrations/supabase/types";

export type ActionResult = { ok: true; activationId?: string } | { ok: false; code: string };

const toJson = (v: unknown): Json => JSON.parse(JSON.stringify(v ?? null)) as Json;
const errText = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 500);

async function logProvider(providerId: string, operation: string, started: number, error?: unknown) {
  const success = error === undefined;
  await supabaseAdmin.from("provider_api_logs").insert({
    provider_id: providerId,
    operation,
    success,
    error_message: success ? null : errText(error),
    duration_ms: Date.now() - started,
  });
  await supabaseAdmin
    .from("providers")
    .update(success ? { health_status: "ok" } : { health_status: "error", last_error: errText(error), last_error_at: new Date().toISOString() })
    .eq("id", providerId);
}

/** Resolves the adapter and its secrets for a provider. Returns null when either is missing. */
async function resolveProvider(providerId: string, adapterKey: string): Promise<{ adapter: ProviderAdapter; ctx: ProviderContext } | null> {
  const adapter = getAdapter(adapterKey);
  if (!adapter) return null;
  const { data: creds } = await supabaseAdmin.from("provider_credentials").select("label, secret_name").eq("provider_id", providerId);
  const credentials: Record<string, string> = {};
  for (const c of creds ?? []) {
    const value = process.env[c.secret_name];
    if (value) credentials[c.label] = value;
  }
  if (adapter.requiredCredentials.some((label) => !credentials[label])) return null;
  return { adapter, ctx: { credentials } };
}

export async function providerSetupStatus() {
  const { data: providers } = await supabaseAdmin.from("providers").select("id, adapter_key");
  const { data: creds } = await supabaseAdmin.from("provider_credentials").select("provider_id, label, secret_name");
  return {
    adapters: listAdapters(),
    providers: (providers ?? []).map((p) => ({
      id: p.id,
      adapterInstalled: !!getAdapter(p.adapter_key),
      credentials: (creds ?? []).filter((c) => c.provider_id === p.id).map((c) => ({ label: c.label, secretName: c.secret_name, present: !!process.env[c.secret_name] })),
    })),
  };
}

export async function purchaseNumber(userId: string, providerServiceId: string, expectedPrice: number, idempotencyKey: string): Promise<ActionResult> {
  const { data: offer } = await supabaseAdmin
    .from("provider_services")
    .select("id, provider_id, provider_service_code, provider_country_code, provider_operator_code, available_count, providers(id, adapter_key, is_active, activation_ttl_minutes), services(name)")
    .eq("id", providerServiceId)
    .maybeSingle();
  if (!offer?.providers?.is_active) return { ok: false, code: "OFFER_UNAVAILABLE" };

  // Refuse before any charge when the provider is not really connected.
  const resolved = await resolveProvider(offer.provider_id, offer.providers.adapter_key);
  if (!resolved) return { ok: false, code: "PROVIDER_NOT_CONFIGURED" };

  // Atomic: checks balance, debits the wallet and creates the activation in one transaction.
  const { data: reserved, error: reserveError } = await supabaseAdmin.rpc("purchase_reserve", {
    _user_id: userId,
    _provider_service_id: providerServiceId,
    _idempotency_key: idempotencyKey,
    _expected_price: expectedPrice,
  });
  if (reserveError) {
    const known = ["ACCOUNT_SUSPENDED", "OFFER_UNAVAILABLE", "PRICE_CHANGED", "INSUFFICIENT_BALANCE"].find((c) => reserveError.message.includes(c));
    if (!known) console.error("purchase_reserve failed", reserveError);
    return { ok: false, code: known ?? "OFFER_UNAVAILABLE" };
  }
  const r = reserved as { activation_id: string; duplicate: boolean };
  if (r.duplicate) return { ok: true, activationId: r.activation_id };

  const started = Date.now();
  try {
    const result = await resolved.adapter.purchaseNumber(resolved.ctx, {
      serviceCode: offer.provider_service_code,
      countryCode: offer.provider_country_code,
      operatorCode: offer.provider_operator_code,
    });
    if (!result.providerActivationId || !result.phoneNumber) throw new Error("Provider returned no number");
    const expiresAt = result.expiresAt ?? new Date(Date.now() + offer.providers.activation_ttl_minutes * 60000).toISOString();
    await supabaseAdmin
      .from("activations")
      .update({ provider_activation_id: result.providerActivationId, phone_number: result.phoneNumber, status: "waiting_sms", expires_at: expiresAt, provider_response: toJson(result.raw) })
      .eq("id", r.activation_id);
    await supabaseAdmin.from("provider_services").update({ available_count: Math.max(0, offer.available_count - 1) }).eq("id", offer.id);
    await supabaseAdmin.from("notifications").insert({
      user_id: userId,
      type: "purchase_success",
      title: "Número comprado",
      body: `${offer.services?.name ?? "Serviço"}: ${result.phoneNumber}`,
    });
    await logProvider(offer.provider_id, "purchase", started);
    return { ok: true, activationId: r.activation_id };
  } catch (e) {
    console.error("provider purchase failed", e);
    await supabaseAdmin.from("activations").update({ provider_response: toJson({ error: errText(e) }) }).eq("id", r.activation_id);
    await supabaseAdmin.rpc("activation_refund", { _activation_id: r.activation_id, _status: "refunded", _reason: "A compra falhou no fornecedor. Valor devolvido." });
    await logProvider(offer.provider_id, "purchase", started, e);
    return { ok: false, code: "PROVIDER_FAILED" };
  }
}

type ActivationRow = {
  id: string;
  user_id: string;
  status: string;
  expires_at: string | null;
  otp_code: string | null;
  provider_id: string;
};

/** Stores what the provider reported. Only real provider messages are ever written. */
export async function applyStatus(a: ActivationRow, status: StatusResult, refundOnExpiry: boolean) {
  let hasSms = a.status === "sms_received" || !!a.otp_code;
  for (const m of status.messages) {
    const { data: inserted } = await supabaseAdmin
      .from("sms_messages")
      .upsert(
        { activation_id: a.id, user_id: a.user_id, body: m.body, code: m.code, sender: m.sender, provider_message_id: m.id, ...(m.receivedAt ? { received_at: m.receivedAt } : {}) },
        { onConflict: "activation_id,provider_message_id", ignoreDuplicates: true },
      )
      .select("id");
    if (inserted && inserted.length > 0) {
      hasSms = true;
      await supabaseAdmin.from("activations").update({ status: "sms_received", ...(m.code ? { otp_code: m.code } : {}) }).eq("id", a.id);
      await supabaseAdmin.from("notifications").insert({ user_id: a.user_id, type: "sms_received", title: "SMS recebido", body: m.code ? `Código: ${m.code}` : m.body.slice(0, 140) });
    }
  }
  const timedOut = a.expires_at ? new Date(a.expires_at).getTime() < Date.now() : false;
  if (status.state === "completed" || ((status.state === "expired" || timedOut) && hasSms)) {
    await supabaseAdmin.from("activations").update({ status: "completed", completed_at: new Date().toISOString(), provider_response: toJson(status.raw) }).eq("id", a.id);
  } else if (status.state === "expired" || status.state === "cancelled" || timedOut) {
    const finalStatus = status.state === "cancelled" ? "cancelled" : "expired";
    if (refundOnExpiry) {
      await supabaseAdmin.rpc("activation_refund", { _activation_id: a.id, _status: finalStatus, _reason: "Ativação sem SMS. Valor devolvido." });
    } else {
      await supabaseAdmin.from("activations").update({ status: finalStatus }).eq("id", a.id);
    }
    if (finalStatus === "expired") {
      await supabaseAdmin.from("notifications").insert({ user_id: a.user_id, type: "activation_expired", title: "Ativação expirada", body: "O número expirou sem receber SMS." });
    }
  }
}

export async function refreshActivations(userId: string): Promise<{ checked: number }> {
  const { data: rows } = await supabaseAdmin
    .from("activations")
    .select("id, user_id, status, expires_at, otp_code, provider_id, provider_activation_id, providers(adapter_key, refund_on_expiry)")
    .eq("user_id", userId)
    .in("status", ["waiting_sms", "sms_received"])
    .order("created_at", { ascending: false })
    .limit(20);
  for (const a of rows ?? []) {
    const refund = a.providers?.refund_on_expiry ?? true;
    const resolved = a.providers ? await resolveProvider(a.provider_id, a.providers.adapter_key) : null;
    if (!resolved || !a.provider_activation_id) {
      // Without a live provider link we can only apply the time limit.
      await applyStatus(a, { state: "waiting", messages: [], raw: null }, refund);
      continue;
    }
    const started = Date.now();
    try {
      const status = await resolved.adapter.getStatus(resolved.ctx, a.provider_activation_id);
      await applyStatus(a, status, refund);
      await logProvider(a.provider_id, "status", started);
    } catch (e) {
      console.error("provider status failed", e);
      await logProvider(a.provider_id, "status", started, e);
    }
  }
  return { checked: rows?.length ?? 0 };
}

export async function cancelActivation(userId: string, activationId: string): Promise<ActionResult> {
  const { data: a } = await supabaseAdmin
    .from("activations")
    .select("id, user_id, status, created_at, provider_id, provider_activation_id, providers(adapter_key, supports_cancel, refund_on_cancel, cancel_min_wait_seconds)")
    .eq("id", activationId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!a || a.status !== "waiting_sms" || !a.provider_activation_id) return { ok: false, code: "NOT_FOUND" };
  if (!a.providers?.supports_cancel) return { ok: false, code: "CANCEL_NOT_SUPPORTED" };
  if (Date.now() - new Date(a.created_at).getTime() < a.providers.cancel_min_wait_seconds * 1000) return { ok: false, code: "CANCEL_TOO_EARLY" };
  const resolved = await resolveProvider(a.provider_id, a.providers.adapter_key);
  if (!resolved?.adapter.cancel) return { ok: false, code: "CANCEL_NOT_SUPPORTED" };
  const started = Date.now();
  try {
    await resolved.adapter.cancel(resolved.ctx, a.provider_activation_id);
    await logProvider(a.provider_id, "cancel", started);
  } catch (e) {
    console.error("provider cancel failed", e);
    await logProvider(a.provider_id, "cancel", started, e);
    return { ok: false, code: "PROVIDER_FAILED" };
  }
  if (a.providers.refund_on_cancel) {
    await supabaseAdmin.rpc("activation_refund", { _activation_id: a.id, _status: "cancelled", _reason: "Ativação cancelada. Valor devolvido." });
  } else {
    await supabaseAdmin.from("activations").update({ status: "cancelled", cancelled_at: new Date().toISOString() }).eq("id", a.id);
  }
  return { ok: true, activationId: a.id };
}

/** Updates prices and stock of the mapped offers from the provider's real data. */
export async function syncProvider(providerId: string): Promise<{ ok: boolean; code?: string; updated?: number }> {
  const { data: p } = await supabaseAdmin.from("providers").select("id, adapter_key").eq("id", providerId).maybeSingle();
  if (!p) return { ok: false, code: "NOT_FOUND" };
  const resolved = await resolveProvider(p.id, p.adapter_key);
  if (!resolved) return { ok: false, code: "PROVIDER_NOT_CONFIGURED" };
  const started = Date.now();
  try {
    const offers = await resolved.adapter.fetchOffers(resolved.ctx);
    const { data: mapped } = await supabaseAdmin
      .from("provider_services")
      .select("id, provider_service_code, provider_country_code, provider_operator_code")
      .eq("provider_id", p.id);
    const now = new Date().toISOString();
    let updated = 0;
    for (const m of mapped ?? []) {
      const o = offers.find((x) => x.serviceCode === m.provider_service_code && x.countryCode === m.provider_country_code && (x.operatorCode ?? null) === (m.provider_operator_code ?? null));
      await supabaseAdmin
        .from("provider_services")
        .update(o ? { cost_price: o.cost, available_count: o.count, last_synced_at: now } : { available_count: 0, last_synced_at: now })
        .eq("id", m.id);
      if (o) updated += 1;
    }
    await supabaseAdmin.from("providers").update({ last_sync_at: now }).eq("id", p.id);
    await logProvider(p.id, "sync", started);
    return { ok: true, updated };
  } catch (e) {
    console.error("provider sync failed", e);
    await logProvider(p.id, "sync", started, e);
    return { ok: false, code: "PROVIDER_FAILED" };
  }
}

/** Handles a provider webhook. Returns the HTTP status to answer with. */
export async function handleProviderWebhook(adapterKey: string, request: Request, rawBody: string): Promise<number> {
  const adapter = getAdapter(adapterKey);
  if (!adapter?.verifyWebhook) return 404;
  const { data: p } = await supabaseAdmin.from("providers").select("id, adapter_key, refund_on_expiry").eq("adapter_key", adapterKey).maybeSingle();
  if (!p) return 404;
  const resolved = await resolveProvider(p.id, p.adapter_key);
  if (!resolved?.adapter.verifyWebhook) return 404;
  const event = await resolved.adapter.verifyWebhook(resolved.ctx, request, rawBody);
  if (!event) return 401;
  const { data: a } = await supabaseAdmin
    .from("activations")
    .select("id, user_id, status, expires_at, otp_code, provider_id")
    .eq("provider_id", p.id)
    .eq("provider_activation_id", event.providerActivationId)
    .maybeSingle();
  if (a && (a.status === "waiting_sms" || a.status === "sms_received")) await applyStatus(a, event.status, p.refund_on_expiry);
  return 200;
}
