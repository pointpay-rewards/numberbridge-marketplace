import { createFileRoute } from "@tanstack/react-router";

// Incoming SMS webhooks from providers. Each adapter verifies its own provider's
// signature; a provider without a verifying adapter gets 404 and nothing is stored.
export const Route = createFileRoute("/api/public/provider-webhook/$adapter")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        if (!/^[a-z0-9_-]{1,40}$/.test(params.adapter)) return new Response("Not found", { status: 404 });
        const rawBody = await request.text();
        if (rawBody.length > 100_000) return new Response("Payload too large", { status: 413 });
        const { handleProviderWebhook } = await import("@/lib/activations.server");
        const status = await handleProviderWebhook(params.adapter, request, rawBody);
        return new Response(status === 200 ? "ok" : "rejected", { status });
      },
    },
  },
});
