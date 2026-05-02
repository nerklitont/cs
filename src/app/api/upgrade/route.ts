import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  ROLL_RANGE,
  chanceToThreshold,
  computeRoll,
  generateClientSeed,
  generateServerSeed,
  hashServerSeed,
  upgradeChance,
} from "@/lib/provably-fair";
import { getSetting } from "@/lib/settings";
import { z } from "zod";

const schema = z.object({
  inputInventoryIds: z.array(z.string()).min(1).max(20),
  targetItemId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const houseEdge = Number(await getSetting("house_edge_upgrade")) || 0.05;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const u = await tx.user.findUnique({ where: { id: session.user.id } });
      if (!u) throw new Error("user_not_found");
      if (u.banned) throw new Error("banned");

      const inv = await tx.inventory.findMany({
        where: { id: { in: parsed.data.inputInventoryIds }, userId: u.id, status: "AVAILABLE" },
      });
      if (inv.length !== parsed.data.inputInventoryIds.length) {
        throw new Error("inventory_mismatch");
      }
      const inputUSDCents = inv.reduce((acc, i) => acc + i.priceUSDCents, 0);
      const target = await tx.item.findUnique({ where: { id: parsed.data.targetItemId } });
      if (!target) throw new Error("target_not_found");
      if (target.priceUSDCents <= inputUSDCents) throw new Error("target_too_cheap");

      const chance = upgradeChance(inputUSDCents, target.priceUSDCents, houseEdge);
      const threshold = chanceToThreshold(chance);

      const serverSeed = generateServerSeed();
      const serverSeedHash = hashServerSeed(serverSeed);
      const clientSeed = u.clientSeed || generateClientSeed();
      const nonce = u.rollNonce + 1;
      const roll = computeRoll(serverSeed, clientSeed, nonce);
      const win = roll < threshold;

      const rollRow = await tx.roll.create({
        data: {
          type: "UPGRADE",
          userId: u.id,
          serverSeed,
          serverSeedHash,
          clientSeed,
          nonce,
          rollValue: roll,
          successThreshold: threshold,
          targetItemId: target.id,
          resultItemId: win ? target.id : null,
          isWin: win,
          revealedAt: new Date(),
          upgradeInputs: inv.map((i) => ({
            inventoryId: i.id,
            itemId: i.itemId,
            priceUSDCents: i.priceUSDCents,
          })),
        },
      });

      // Lock all input inventories
      await tx.inventory.updateMany({
        where: { id: { in: inv.map((i) => i.id) } },
        data: { status: "LOCKED" },
      });

      if (win) {
        await tx.inventory.create({
          data: {
            userId: u.id,
            itemId: target.id,
            status: "AVAILABLE",
            priceUSDCents: target.priceUSDCents,
            source: "UPGRADE",
            rollId: rollRow.id,
          },
        });
      }

      await tx.user.update({
        where: { id: u.id },
        data: {
          rollNonce: { increment: 1 },
          clientSeed,
        },
      });

      await tx.transaction.create({
        data: {
          userId: u.id,
          type: "UPGRADE",
          amountCents: 0,
          currency: u.currency,
          description: `Upgrade ${win ? "won" : "lost"}: target ${target.name}`,
          meta: {
            rollId: rollRow.id,
            inputUSDCents,
            targetUSDCents: target.priceUSDCents,
            chance,
            win,
          },
        },
      });

      return {
        win,
        rollValue: roll,
        threshold,
        range: ROLL_RANGE,
        serverSeed,
        serverSeedHash,
        clientSeed,
        nonce,
      };
    });
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
