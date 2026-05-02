/**
 * Thin client for the market.csgo.com API v2.
 *
 * Docs: https://market.csgo.com/api
 *
 * - Public endpoints (prices/USD.json, prices/RUB.json) work without an API key.
 * - Authenticated endpoints (buy-for, get-money, etc.) require the operator's
 *   key, configurable in the Admin panel and stored encrypted in DB.
 *
 * We rate-limit to stay under the 5 req/sec hard limit.
 */
import { getSetting } from "./settings";

const BASE = "https://market.csgo.com/api/v2";

async function rateLimitedFetch(url: string, init?: RequestInit) {
  // Simple 200ms delay between calls per process. Good enough for MVP.
  await new Promise((r) => setTimeout(r, 220));
  return fetch(url, { ...init, cache: "no-store" });
}

async function withKey(url: string): Promise<string> {
  const key = await getSetting("csgo_market_api_key");
  if (!key) throw new MarketAuthError("CSGO Market API key is not configured");
  return `${url}${url.includes("?") ? "&" : "?"}key=${encodeURIComponent(key)}`;
}

export class MarketAuthError extends Error {}
export class MarketHttpError extends Error {
  status: number;
  body?: unknown;
  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

export interface MarketPriceItem {
  market_hash_name: string;
  volume?: string;
  price: string; // string number in main currency units
  currency?: string;
  // Image is not in this endpoint; we attach via a Steam community CDN URL.
  imageUrl?: string;
}

interface RawPriceListResponse {
  success: boolean;
  currency: string;
  time: number;
  items: { market_hash_name: string; volume: string; price: string }[];
}

/**
 * Public price list. Currency is "USD" or "RUB".
 */
export async function fetchPublicPrices(currency: "USD" | "RUB" = "USD"): Promise<MarketPriceItem[]> {
  const url = `${BASE}/prices/${currency}.json`;
  const res = await rateLimitedFetch(url);
  if (!res.ok) throw new MarketHttpError(res.status, `prices fetch failed: ${res.status}`);
  const json = (await res.json()) as RawPriceListResponse;
  if (!json.success) throw new MarketHttpError(200, "prices: success=false");
  return json.items.map((i) => ({
    market_hash_name: i.market_hash_name,
    volume: i.volume,
    price: i.price,
    currency: json.currency,
  }));
}

/**
 * Search for one item by hash name (best offer).
 */
export async function searchItemByHashName(hashName: string): Promise<{
  success: boolean;
  min_price?: string;
  currency?: string;
  list?: { id: string; class_id: string; instance_id: string; price: string }[];
} | null> {
  const url = await withKey(
    `${BASE}/search-item-by-hash-name-specific?hash_name=${encodeURIComponent(hashName)}`,
  );
  const res = await rateLimitedFetch(url);
  if (!res.ok) return null;
  return res.json();
}

/**
 * Buy an item and ship it directly to a Steam user via partner+token.
 * Used for "Withdraw" feature.
 *
 * @param hashName     market hash name of the desired skin
 * @param maxPriceCents   maximum price in cents (1 USD = 1000 in their API for cs:go cents)
 * @param partner      Steam ID32 of the receiving user
 * @param token        trade token of the receiving user (from their trade URL)
 * @param customId     unique id we generate to track this purchase
 */
export async function buyForUser(opts: {
  hashName: string;
  maxPriceMarketUnits: number;
  partner: string;
  token: string;
  customId: string;
}): Promise<{ success: boolean; id?: string; error?: string; raw?: unknown }> {
  const params = new URLSearchParams({
    hash_name: opts.hashName,
    price: String(opts.maxPriceMarketUnits),
    partner: opts.partner,
    token: opts.token,
    custom_id: opts.customId,
  });
  const url = await withKey(`${BASE}/buy-for?${params.toString()}`);
  const res = await rateLimitedFetch(url);
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return {
    success: Boolean(json.success),
    id: typeof json.id === "string" ? json.id : undefined,
    error: typeof json.error === "string" ? json.error : undefined,
    raw: json,
  };
}

/**
 * Poll status of a previous buy-for by our custom_id.
 */
export async function getBuyInfoByCustomId(customId: string): Promise<unknown> {
  const url = await withKey(
    `${BASE}/get-buy-info-by-custom-id?custom_id=${encodeURIComponent(customId)}`,
  );
  const res = await rateLimitedFetch(url);
  if (!res.ok) throw new MarketHttpError(res.status, "get-buy-info-by-custom-id failed");
  return res.json();
}

/**
 * Get operator account balance (for admin display).
 */
export async function getMoney(): Promise<{ success: boolean; money?: number; currency?: string }> {
  const url = await withKey(`${BASE}/get-money`);
  const res = await rateLimitedFetch(url);
  if (!res.ok) throw new MarketHttpError(res.status, "get-money failed");
  return res.json();
}

/**
 * Build a Steam community CDN URL for a skin icon based on icon_url string,
 * if we have one. We don't have access to icon_url from public price endpoints,
 * so we synthesize a reliable CDN-hosted preview using community market images.
 */
export function steamMarketImageUrl(hashName: string, large = false): string {
  // Fallback: Steam community market image render endpoint.
  const size = large ? "360fx360f" : "256fx256f";
  return `https://community.cloudflare.steamstatic.com/economy/image/class/730/${size}?hash_name=${encodeURIComponent(
    hashName,
  )}`;
}

/**
 * The Steam Market public listing URL gives an `image` field. We don't want to
 * scrape it at runtime, so we expose a deterministic image URL via Steam's
 * `economy/image/...` if we cache icon_url; otherwise we use the steamcommunity
 * marketplace render endpoint via market_hash_name.
 *
 * Fallback / generic:
 *   https://steamcommunity.com/market/listings/730/<hash_name>/render
 *
 * For most cases an image URL is set on the Item record by an admin or by the
 * seed script; this helper is only a last resort.
 */
export function fallbackImageFor(hashName: string): string {
  return steamMarketImageUrl(hashName);
}
