import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const admin = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!admin || admin.role !== "ADMIN") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const u = await prisma.user.findUnique({ where: { id: params.id } });
  if (!u) return NextResponse.json({ error: "not_found" }, { status: 404 });
  await prisma.user.update({ where: { id: u.id }, data: { banned: !u.banned } });
  return NextResponse.json({ ok: true });
}
