import type { Lang } from "@/contexts/langContext";

export interface LocalizedText {
  en: string;
  ar: string;
  om: string;
  am: string;
}

/**
 * Selects the localized string for all 4 supported languages (en, ar, om, am).
 * TypeScript enforces all 4 keys so no language silently falls back to English.
 */
export function tr(lang: Lang, text: LocalizedText): string {
  switch (lang) {
    case "ar":
      return text.ar;
    case "om":
      return text.om;
    case "am":
      return text.am;
    default:
      return text.en;
  }
}
