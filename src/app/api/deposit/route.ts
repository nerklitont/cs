import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  method: z.enum(["CARD", "CRYPTO", "SKINS"]),
  amountCents: z.number().int().min(100).max(100_000_000),
  currency: z.enum(["USD", "RUB"]),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }

  const { method, amountCents, currency, meta } = parsed.data;

  // TEST MODE — credit immediately. Replace this with real provider integration in production.
  const result = await prisma.$transaction(async (tx) => {
    const u = await tx.user.findUnique({ where: { id: session.user.id } });
    if (!u) throw new Error("user_not_found");

    // Honor user's currency preference: convert if needed.
    const convertCents = currency === u.currency ? amountCents : Math.round(
      currency === "USD" && u.currency === "RUB" ? amountCents * 95 :
      currency === "RUB" && u.currency === "USD" ? amountCents / 95 :
      amountCents,
    );

    const dep = await tx.deposit.create({
      data: {
        userId: u.id,
        amountCents,
        currency,
        method,
        status: "COMPLETED",
        meta: (meta as object) ?? {},
      },
    });

    await tx.user.update({
      where: { id: u.id },
      data: { balanceCents: { increment: convertCents } },
    });

    await tx.transaction.create({
      data: {
        userId: u.id,
        type: "DEPOSIT",
        amountCents: convertCents,
        currency: u.currency,
        description: `Deposit via ${method}`,
        meta: { depositId: dep.id, originalAmountCents: amountCents, originalCurrency: currency },
      },
    });

    return dep;
  });

  return NextResponse.json({ ok: true, depositId: result.id });
}
