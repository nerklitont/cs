import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toCurrency } from "@/lib/utils";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const inv = await tx.inventory.findUnique({
        where: { id: params.id },
        include: { item: true },
      });
      if (!inv || inv.userId !== session.user.id) throw new Error("not_found");
      if (inv.status !== "AVAILABLE") throw new Error("not_available");

      const user = await tx.user.findUnique({ where: { id: session.user.id } });
      if (!user) throw new Error("user_not_found");

      const credit = toCurrency(inv.priceUSDCents, user.currency);

      await tx.inventory.update({
        where: { id: inv.id },
        data: { status: "SOLD" },
      });

      await tx.user.update({
        where: { id: user.id },
        data: { balanceCents: { increment: credit } },
      });

      await tx.transaction.create({
        data: {
          userId: user.id,
          type: "SELL",
          amountCents: credit,
          currency: user.currency,
          description: `Sold ${inv.item.name}`,
          meta: { inventoryId: inv.id, itemId: inv.itemId },
        },
      });

      return { creditedCents: credit, currency: user.currency };
    });
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
