import { headers } from "next/headers";

const RU_COUNTRIES = new Set(["RU", "BY", "KZ", "KG", "UZ", "AZ", "AM", "TJ", "TM", "MD", "GE"]);

/**
 * Choose default currency for an unauthenticated user based on geo headers.
 * Falls back to USD.
 */
export function detectDefaultCurrency(): "USD" | "RUB" {
  const override = process.env.DEFAULT_CURRENCY?.toUpperCase();
  if (override === "USD" || override === "RUB") return override;
  try {
    const h = headers();
    const country =
      h.get("x-vercel-ip-country") ||
      h.get("cf-ipcountry") ||
      h.get("x-country") ||
      "";
    if (RU_COUNTRIES.has(country.toUpperCase())) return "RUB";
  } catch {
    /* no headers context */
  }
  return "USD";
}
