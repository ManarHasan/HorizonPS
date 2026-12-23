import type { Direction } from "@mui/material";

export const supportedLanguages = ["en", "ar"] as const;

export type SupportedLanguage = (typeof supportedLanguages)[number];

export function normalizeLanguage(value?: string | null): SupportedLanguage {
  return value === "ar" ? "ar" : "en";
}

export function languageDirection(language: string): Direction {
  return normalizeLanguage(language) === "ar" ? "rtl" : "ltr";
}

export const languageLabels: Record<SupportedLanguage, string> = {
  en: "English",
  ar: "العربية"
};
