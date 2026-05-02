import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const admin = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!admin || admin.role !== "ADMIN") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as { amountCents?: number };
  const amount = Number(body.amountCents);
  if (!Number.isFinite(amount) || amount === 0) {
    return NextResponse.json({ error: "invalid_amount" }, { status: 400 });
  }

  await prisma.$transaction(async (tx) => {
    const u = await tx.user.findUnique({ where: { id: params.id } });
    if (!u) throw new Error("not_found");
    await tx.user.update({
      where: { id: u.id },
      data: { balanceCents: { increment: amount } },
    });
    await tx.transaction.create({
      data: {
        userId: u.id,
        type: "ADMIN_ADJUST",
        amountCents: amount,
        currency: u.currency,
        description: `Admin adjust by ${admin.username ?? admin.email ?? "admin"}`,
      },
    });
  });

  return NextResponse.json({ ok: true });
}
