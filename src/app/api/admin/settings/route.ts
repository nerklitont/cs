import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { setSetting } from "@/lib/settings";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const u = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!u || u.role !== "ADMIN") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as { houseEdge?: string; announcement?: string };
  if (typeof body.houseEdge === "string") {
    const v = Number(body.houseEdge);
    if (!Number.isFinite(v) || v < 0 || v > 0.5) {
      return NextResponse.json({ error: "invalid_house_edge" }, { status: 400 });
    }
    await setSetting("house_edge_upgrade", String(v));
  }
  if (typeof body.announcement === "string") {
    await setSetting("site_announcement", body.announcement);
  }
  return NextResponse.json({ ok: true });
}
