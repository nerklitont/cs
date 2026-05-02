import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSetting } from "@/lib/settings";
import { randomBytes } from "crypto";

const STEAM_OPENID = "https://steamcommunity.com/openid/login";
const STEAM_ID_RE = /^https?:\/\/steamcommunity\.com\/openid\/id\/(\d+)$/;

async function verifySignature(query: URLSearchParams): Promise<boolean> {
  // Re-send all openid.* params with mode=check_authentication to Steam.
  const verifyParams = new URLSearchParams();
  query.forEach((v, k) => {
    if (k.startsWith("openid.")) verifyParams.set(k, v);
  });
  verifyParams.set("openid.mode", "check_authentication");
  const res = await fetch(STEAM_OPENID, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: verifyParams.toString(),
  });
  const text = await res.text();
  return /is_valid\s*:\s*true/i.test(text);
}

async function fetchSteamProfile(steamId: string): Promise<{ name?: string; avatar?: string } | null> {
  const apiKey = await getSetting("steam_web_api_key");
  if (!apiKey) return null;
  try {
    const url = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${encodeURIComponent(
      apiKey,
    )}&steamids=${steamId}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { response?: { players?: Array<Record<string, unknown>> } };
    const player = json.response?.players?.[0];
    if (!player) return null;
    return {
      name: typeof player.personaname === "string" ? player.personaname : undefined,
      avatar: typeof player.avatarfull === "string" ? player.avatarfull : undefined,
    };
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const params = url.searchParams;
  if (params.get("openid.mode") !== "id_res") {
    return NextResponse.redirect(new URL("/login?error=steam_cancelled", req.url));
  }
  const ok = await verifySignature(params);
  if (!ok) {
    return NextResponse.redirect(new URL("/login?error=steam_invalid", req.url));
  }
  const claimed = params.get("openid.claimed_id") ?? "";
  const m = claimed.match(STEAM_ID_RE);
  if (!m) {
    return NextResponse.redirect(new URL("/login?error=steam_no_id", req.url));
  }
  const steamId = m[1];
  const profile = await fetchSteamProfile(steamId);

  // Issue a single-use session ticket and redirect into the NextAuth `steam` provider.
  const ticket = randomBytes(32).toString("hex");
  const payload = {
    steamId,
    username: profile?.name,
    avatar: profile?.avatar,
    createdAt: Date.now(),
  };
  await prisma.appSetting.create({
    data: {
      key: `steam_session:${ticket}`,
      value: JSON.stringify(payload),
      encrypted: false,
    },
  });
  const redirect = new URL("/login/steam-finish", req.url);
  redirect.searchParams.set("ticket", ticket);
  return NextResponse.redirect(redirect);
}
