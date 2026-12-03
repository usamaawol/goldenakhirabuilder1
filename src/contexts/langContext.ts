import { createContext, useContext } from "react";
import type { Translations } from "@/contexts/LanguageContext";

export type Lang = "en" | "ar" | "om" | "am";

export interface LangContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Translations;
  dir: "ltr" | "rtl";
}

export const LanguageContext = createContext<LangContextType | null>(null);

export function useLang(): LangContextType {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLang must be used within LanguageProvider");
  return context;
}
