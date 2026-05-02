import { createHash, createHmac, randomBytes } from "crypto";

export const ROLL_RANGE = 10_000_000; // 0..9_999_999

export function generateServerSeed(): string {
  return randomBytes(32).toString("hex");
}

export function hashServerSeed(serverSeed: string): string {
  return createHash("sha256").update(serverSeed).digest("hex");
}

export function generateClientSeed(): string {
  return randomBytes(8).toString("hex");
}

/**
 * Compute a deterministic roll value 0..ROLL_RANGE-1 from server+client seed+nonce.
 * Standard "provably fair" pattern (CSGORoll-like): HMAC-SHA256(serverSeed, clientSeed:nonce),
 * take first 8 hex chars as 32-bit int, scale to [0, ROLL_RANGE).
 */
export function computeRoll(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
): number {
  const hmac = createHmac("sha256", serverSeed)
    .update(`${clientSeed}:${nonce}`)
    .digest("hex");
  const slice = hmac.slice(0, 8);
  const intVal = parseInt(slice, 16);
  return intVal % ROLL_RANGE;
}

/**
 * Pick a case item from the weighted list. Returns the index of the chosen item.
 * The roll value is mapped onto the cumulative weight space.
 */
export function pickWeighted<T extends { weight: number }>(
  items: T[],
  roll: number,
): { index: number; item: T } {
  if (items.length === 0) throw new Error("pickWeighted: no items");
  const total = items.reduce((acc, it) => acc + it.weight, 0);
  if (total <= 0) throw new Error("pickWeighted: weights total <= 0");
  // Map roll to [0, total)
  const target = (roll / ROLL_RANGE) * total;
  let acc = 0;
  for (let i = 0; i < items.length; i++) {
    acc += items[i].weight;
    if (target < acc) return { index: i, item: items[i] };
  }
  return { index: items.length - 1, item: items[items.length - 1] };
}

/**
 * Compute the success threshold for an upgrade.
 * - inputUSDCents = sum of input items' USD cents
 * - targetUSDCents = target item USD cents
 * - houseEdge = 0..1 (5% = 0.05)
 *
 * Probability = (inputUSDCents / targetUSDCents) * (1 - houseEdge), clamped to [0.005, 0.95].
 */
export function upgradeChance(
  inputUSDCents: number,
  targetUSDCents: number,
  houseEdge: number,
): number {
  if (targetUSDCents <= 0) return 0;
  const raw = (inputUSDCents / targetUSDCents) * (1 - houseEdge);
  if (raw < 0.005) return 0.005;
  if (raw > 0.95) return 0.95;
  return raw;
}

/**
 * Convert a probability 0..1 to an integer threshold in [0, ROLL_RANGE).
 * Roll < threshold -> WIN.
 */
export function chanceToThreshold(p: number): number {
  return Math.round(p * ROLL_RANGE);
}
