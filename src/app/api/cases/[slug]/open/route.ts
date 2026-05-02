import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  computeRoll,
  generateClientSeed,
  generateServerSeed,
  hashServerSeed,
  pickWeighted,
} from "@/lib/provably-fair";
import { toCurrency } from "@/lib/utils";

export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  const body = await req.json().catch(() => ({}));
  const isDemo = Boolean(body?.demo);

  const c = await prisma.case.findUnique({
    where: { slug: params.slug },
    include: { items: { include: { item: true } } },
  });
  if (!c || !c.isActive) return NextResponse.json({ error: "case_not_found" }, { status: 404 });
  if (c.items.length === 0) return NextResponse.json({ error: "empty_case" }, { status: 400 });

  // Demo: don't touch DB, just return a roll for animation.
  if (isDemo) {
    const fakeServerSeed = generateServerSeed();
    const fakeClient = generateClientSeed();
    const roll = computeRoll(fakeServerSeed, fakeClient, 0);
    const { item: pick } = pickWeighted(
      c.items.map((ci) => ({ weight: ci.weight, item: ci.item })),
      roll,
    );
    return NextResponse.json({
      itemId: pick.item.id,
      serverSeed: fakeServerSeed,
      serverSeedHash: hashServerSeed(fakeServerSeed),
      clientSeed: fakeClient,
      nonce: 0,
      rollValue: roll,
      demo: true,
    });
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const userId = session.user.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user) throw new Error("user_not_found");
      if (user.banned) throw new Error("banned");

      const userPriceCents = toCurrency(c.priceUSDCents, user.currency);
      if (user.balanceCents < userPriceCents) throw new Error("insufficient_balance");

      const serverSeed = generateServerSeed();
      const serverSeedHash = hashServerSeed(serverSeed);
      const clientSeed = user.clientSeed || generateClientSeed();
      const nonce = user.rollNonce + 1;
      const roll = computeRoll(serverSeed, clientSeed, nonce);

      const weighted = c.items.map((ci) => ({
        weight: ci.weight,
        item: ci.item,
      }));
      const { item: pick } = pickWeighted(weighted, roll);
      const item = pick.item;

      const rollRow = await tx.roll.create({
        data: {
          type: "CASE",
          userId: user.id,
          caseId: c.id,
          serverSeed,
          serverSeedHash,
          clientSeed,
          nonce,
          rollValue: roll,
          resultItemId: item.id,
          isWin: true,
          revealedAt: new Date(),
        },
      });

      const inventory = await tx.inventory.create({
        data: {
          userId: user.id,
          itemId: item.id,
          status: "AVAILABLE",
          priceUSDCents: item.priceUSDCents,
          source: "CASE",
          rollId: rollRow.id,
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: {
          balanceCents: { decrement: userPriceCents },
          rollNonce: { increment: 1 },
          clientSeed: clientSeed,
        },
      });

      await tx.transaction.create({
        data: {
          userId: user.id,
          type: "CASE_OPEN",
          amountCents: -userPriceCents,
          currency: user.currency,
          description: `Open case: ${c.name}`,
          meta: { caseId: c.id, rollId: rollRow.id, inventoryId: inventory.id },
        },
      });

      return {
        itemId: item.id,
        inventoryId: inventory.id,
        serverSeed,
        serverSeedHash,
        clientSeed,
        nonce,
        rollValue: roll,
      };
    });

    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    const status = msg === "insufficient_balance" ? 402 : msg === "unauthorized" ? 401 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
