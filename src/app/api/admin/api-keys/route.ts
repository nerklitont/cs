import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { setSetting, clearSetting } from "@/lib/settings";

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const u = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!u || u.role !== "ADMIN") return null;
  return u;
}

export async function POST(req: NextRequest) {
  const u = await requireAdmin();
  if (!u) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as {
    csgoMarketApiKey?: string;
    steamWebApiKey?: string;
  };
  if (typeof body.csgoMarketApiKey === "string" && body.csgoMarketApiKey.trim()) {
    await setSetting("csgo_market_api_key", body.csgoMarketApiKey.trim());
  }
  if (typeof body.steamWebApiKey === "string" && body.steamWebApiKey.trim()) {
    await setSetting("steam_web_api_key", body.steamWebApiKey.trim());
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const u = await requireAdmin();
  if (!u) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const which = new URL(req.url).searchParams.get("which");
  if (which === "csgo") await clearSetting("csgo_market_api_key");
  if (which === "steam") await clearSetting("steam_web_api_key");
  return NextResponse.json({ ok: true });
}
