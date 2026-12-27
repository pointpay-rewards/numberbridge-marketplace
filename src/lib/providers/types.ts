// Contract every SMS-number provider integration must implement.
// Each provider gets its own adapter file: providers use different API formats,
// so nothing here assumes a shared wire format. No adapter may invent data:
// every value returned must come from the provider's real API response.

export interface ProviderContext {
  /** Secret values resolved on the server, keyed by the credential label set in the admin panel (e.g. "api_key"). */
  credentials: Record<string, string>;
}

export interface ProviderOffer {
  serviceCode: string;
  countryCode: string;
  operatorCode: string | null;
  /** Cost in the provider's currency. */
  cost: number;
  /** Numbers currently available. */
  count: number;
}

export interface PurchaseInput {
  serviceCode: string;
  countryCode: string;
  operatorCode: string | null;
}

export interface PurchaseResult {
  providerActivationId: string;
  phoneNumber: string;
  /** ISO date when the provider releases the number, when the provider reports it. */
  expiresAt: string | null;
  raw: unknown;
}

export interface ProviderSms {
  /** Stable id of the message at the provider (used to avoid storing a message twice). */
  id: string;
  body: string;
  code: string | null;
  sender: string | null;
  receivedAt: string | null;
}

export interface StatusResult {
  state: "waiting" | "received" | "completed" | "cancelled" | "expired";
  messages: ProviderSms[];
  raw: unknown;
}

export interface WebhookEvent {
  providerActivationId: string;
  status: StatusResult;
}

export interface ProviderAdapter {
  /** Must match the "adapter key" of the provider row in the admin panel. */
  key: string;
  /** Credential labels this adapter needs (e.g. ["api_key"]). */
  requiredCredentials: string[];
  /** Countries, services, prices and availability, in one or several provider calls. */
  fetchOffers(ctx: ProviderContext): Promise<ProviderOffer[]>;
  purchaseNumber(ctx: ProviderContext, input: PurchaseInput): Promise<PurchaseResult>;
  getStatus(ctx: ProviderContext, providerActivationId: string): Promise<StatusResult>;
  /** Omit when the provider cannot cancel. */
  cancel?(ctx: ProviderContext, providerActivationId: string): Promise<{ raw: unknown }>;
  /** Omit when the provider has no webhooks. Must verify the provider's signature and return null when it is invalid. */
  verifyWebhook?(ctx: ProviderContext, request: Request, rawBody: string): Promise<WebhookEvent | null>;
}
