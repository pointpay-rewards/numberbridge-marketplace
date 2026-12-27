import type { ProviderAdapter } from "./types";

// Register real provider adapters here, one file per provider, e.g.:
//   import { exampleAdapter } from "./example.server";
//   const ADAPTERS: ProviderAdapter[] = [exampleAdapter];
// No adapter is registered yet: until one is, purchases are refused before any charge.
const ADAPTERS: ProviderAdapter[] = [];

export function getAdapter(key: string): ProviderAdapter | undefined {
  return ADAPTERS.find((a) => a.key === key);
}

export function listAdapters() {
  return ADAPTERS.map((a) => ({ key: a.key, requiredCredentials: a.requiredCredentials }));
}
