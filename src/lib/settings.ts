import { prisma } from "./db";
import { decrypt, encrypt } from "./encryption";

export type SettingKey =
  | "csgo_market_api_key"
  | "steam_web_api_key"
  | "site_announcement"
  | "house_edge_upgrade";

const ENCRYPTED_KEYS: SettingKey[] = ["csgo_market_api_key", "steam_web_api_key"];

export async function getSetting(key: SettingKey): Promise<string | null> {
  const row = await prisma.appSetting.findUnique({ where: { key } });
  if (!row) {
    if (key === "csgo_market_api_key") return process.env.CSGO_MARKET_API_KEY ?? null;
    if (key === "steam_web_api_key") return process.env.STEAM_API_KEY ?? null;
    if (key === "house_edge_upgrade") return "0.05";
    return null;
  }
  if (row.encrypted) {
    try {
      return decrypt(row.value);
    } catch {
      return null;
    }
  }
  return row.value;
}

export async function setSetting(key: SettingKey, value: string): Promise<void> {
  const encrypted = ENCRYPTED_KEYS.includes(key);
  const stored = encrypted ? encrypt(value) : value;
  await prisma.appSetting.upsert({
    where: { key },
    create: { key, value: stored, encrypted },
    update: { value: stored, encrypted },
  });
}

export async function clearSetting(key: SettingKey): Promise<void> {
  await prisma.appSetting.deleteMany({ where: { key } });
}
