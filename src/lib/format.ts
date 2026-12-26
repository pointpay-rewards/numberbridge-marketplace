export function money(value: number | string | null | undefined, currency = "MZN") {
  const n = Number(value ?? 0);
  return `${n.toLocaleString("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}

export function dateTime(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("pt-PT", { dateStyle: "short", timeStyle: "short" });
}

export function flag(iso: string | null | undefined) {
  if (!iso || iso.length !== 2) return "🌐";
  return String.fromCodePoint(...[...iso.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)));
}

const ISO =
  "MZ AO PT BR ZA CV GW ST TL AF AL DZ AD AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BN BG BF BI KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GT GN GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KW KG LA LV LB LS LR LY LT LU MG MW MY MV ML MT MR MU MX MD MC MN ME MA MM NA NP NL NZ NI NE NG MK NO OM PK PA PG PY PE PH PL QA RO RU RW SA SN RS SC SL SG SK SI SO KR SS ES LK SD SR SE CH SY TW TJ TZ TH TG TT TN TR TM UG UA AE GB US UY UZ VE VN YE ZM ZW".split(
    " ",
  );

export function countryOptions(lang: "pt" | "en" = "pt") {
  const names = new Intl.DisplayNames([lang], { type: "region" });
  return ISO.map((code) => ({ code, name: names.of(code) ?? code }));
}

export function countryName(code: string | null | undefined, lang: "pt" | "en" = "pt") {
  if (!code) return "—";
  try {
    return new Intl.DisplayNames([lang], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export const ACTIVATION_STATUS: Record<string, { label: string; tone: "info" | "ok" | "warn" | "bad" | "muted" }> = {
  pending: { label: "Pendente", tone: "muted" },
  waiting_sms: { label: "A aguardar SMS", tone: "info" },
  sms_received: { label: "SMS recebido", tone: "ok" },
  completed: { label: "Concluída", tone: "ok" },
  cancelled: { label: "Cancelada", tone: "warn" },
  expired: { label: "Expirada", tone: "warn" },
  refunded: { label: "Reembolsada", tone: "bad" },
};

export const DEPOSIT_STATUS: Record<string, { label: string; tone: "info" | "ok" | "warn" | "bad" | "muted" }> = {
  pending: { label: "Pendente", tone: "warn" },
  approved: { label: "Aprovado", tone: "ok" },
  rejected: { label: "Rejeitado", tone: "bad" },
};

export const TICKET_STATUS: Record<string, { label: string; tone: "info" | "ok" | "warn" | "bad" | "muted" }> = {
  open: { label: "Aberto", tone: "warn" },
  answered: { label: "Respondido", tone: "ok" },
  closed: { label: "Fechado", tone: "muted" },
};

export const TX_TYPE: Record<string, string> = {
  deposit: "Depósito",
  purchase: "Compra de número",
  refund: "Reembolso",
  admin_credit: "Crédito administrativo",
  admin_debit: "Débito administrativo",
};

const ERRORS: Record<string, string> = {
  ACCOUNT_SUSPENDED: "A sua conta está suspensa. Contacte o suporte.",
  OFFER_UNAVAILABLE: "Este serviço já não está disponível.",
  PRICE_CHANGED: "O preço foi atualizado. Verifique o novo preço e tente novamente.",
  INSUFFICIENT_BALANCE: "Saldo insuficiente.",
  METHOD_UNAVAILABLE: "Este método de pagamento não está disponível.",
  AMOUNT_OUT_OF_RANGE: "O valor está fora dos limites permitidos.",
  DUPLICATE_TRANSACTION: "Este ID de transação já foi enviado.",
  INVALID_RECEIPT: "Comprovativo inválido.",
  ALREADY_REVIEWED: "Este depósito já foi analisado.",
  REASON_REQUIRED: "Indique um motivo.",
  INVALID_AMOUNT: "Valor inválido.",
  FORBIDDEN: "Sem permissão.",
  CANNOT_SUSPEND_SELF: "Não pode suspender a sua própria conta.",
  PROVIDER_NOT_CONFIGURED: "Este fornecedor ainda não está ligado. Nenhum valor foi cobrado.",
  PROVIDER_FAILED: "O fornecedor não conseguiu entregar um número. Nenhum valor foi cobrado.",
  CANCEL_NOT_SUPPORTED: "Este fornecedor não permite cancelar.",
  CANCEL_TOO_EARLY: "Ainda não é possível cancelar. Tente dentro de instantes.",
  NOT_FOUND: "Não encontrado.",
};

export function errorMessage(e: unknown) {
  const raw = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String(e.message) : String(e);
  for (const key of Object.keys(ERRORS)) if (raw.includes(key)) return ERRORS[key] ?? raw;
  return raw || "Ocorreu um erro. Tente novamente.";
}
