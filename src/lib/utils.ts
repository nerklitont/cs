import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format an integer cents amount into a human-readable money string.
 * Example: formatPrice(12345, "USD") -> "$123.45"
 */
export function formatPrice(cents: number, currency: "USD" | "RUB" = "USD") {
  const value = cents / 100;
  if (currency === "RUB") {
    return new Intl.NumberFormat("ru-RU", {
      style: "currency",
      currency: "RUB",
      maximumFractionDigits: 2,
    }).format(value);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Convert an USD-cents value to a target currency cents value, using a
 * fixed FX rate. We keep this conservative & static; can be wired to a
 * live rate source later via AppSetting.
 */
const FX = {
  USD_TO_RUB: 95,
};

export function toCurrency(usdCents: number, currency: "USD" | "RUB"): number {
  if (currency === "USD") return usdCents;
  return Math.round(usdCents * FX.USD_TO_RUB);
}

export function rarityColor(rarity: string) {
  switch (rarity) {
    case "CONSUMER":
      return "#b0c3d9";
    case "INDUSTRIAL":
      return "#5e98d9";
    case "MILSPEC":
      return "#4b69ff";
    case "RESTRICTED":
      return "#8847ff";
    case "CLASSIFIED":
      return "#d32ce6";
    case "COVERT":
      return "#eb4b4b";
    case "CONTRABAND":
      return "#e4ae39";
    case "EXTRAORDINARY":
      return "#ffd700";
    default:
      return "#9ca3af";
  }
}

export function rarityLabel(rarity: string) {
  switch (rarity) {
    case "CONSUMER":
      return "Consumer";
    case "INDUSTRIAL":
      return "Industrial";
    case "MILSPEC":
      return "Mil-Spec";
    case "RESTRICTED":
      return "Restricted";
    case "CLASSIFIED":
      return "Classified";
    case "COVERT":
      return "Covert";
    case "CONTRABAND":
      return "Contraband";
    case "EXTRAORDINARY":
      return "Extraordinary";
    default:
      return rarity;
  }
}
