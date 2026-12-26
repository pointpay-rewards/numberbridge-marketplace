import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

// Portuguese is the source language: the Portuguese sentence is the key.
// To add English, fill the `en` dictionary below (missing keys fall back to Portuguese).
export type Lang = "pt" | "en";

const dictionaries: Record<Lang, Record<string, string>> = {
  pt: {},
  en: {
    Comprar: "Buy",
    Ativações: "Activations",
    Carteira: "Wallet",
    Conta: "Account",
    Suporte: "Support",
    Notificações: "Notifications",
    Sair: "Log out",
  },
};

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (s: string) => string };
const I18nContext = createContext<Ctx>({ lang: "pt", setLang: () => {}, t: (s) => s });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("pt");
  const value = useMemo<Ctx>(
    () => ({ lang, setLang, t: (s) => dictionaries[lang][s] ?? s }),
    [lang],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT() {
  return useContext(I18nContext);
}
