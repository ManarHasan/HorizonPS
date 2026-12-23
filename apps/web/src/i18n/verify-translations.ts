import { ar } from "./locales/ar";
import { en } from "./locales/en";

function flatten(value: unknown, prefix = ""): string[] {
  if (!value || typeof value !== "object") return [prefix];
  return Object.entries(value).flatMap(([key, child]) => flatten(child, prefix ? `${prefix}.${key}` : key));
}

const enKeys = new Set(flatten(en));
const arKeys = new Set(flatten(ar));
const missingInArabic = [...enKeys].filter((key) => !arKeys.has(key));
const missingInEnglish = [...arKeys].filter((key) => !enKeys.has(key));

if (missingInArabic.length || missingInEnglish.length) {
  throw new Error([
    missingInArabic.length ? `Missing Arabic keys: ${missingInArabic.join(", ")}` : "",
    missingInEnglish.length ? `Missing English keys: ${missingInEnglish.join(", ")}` : ""
  ].filter(Boolean).join("\n"));
}
