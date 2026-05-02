import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buyForUser, MarketAuthError } from "@/lib/csgo-market";
import { toCurrency } from "@/lib/utils";

const TRADE_URL_RE = /^https:\/\/steamcommunity\.com\/tradeoffer\/new\/\?partner=(\d+)&token=([A-Za-z0-9_-]+)$/;

export async function POST(_req: NextRequest, { params }: { params: { id: string; op: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const admin = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!admin || admin.role !== "ADMIN") return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const w = await prisma.withdrawal.findUnique({
    where: { id: params.id },
    include: { inventory: { include: { item: true } }, user: true },
  });
  if (!w) return NextResponse.json({ error: "not_found" }, { status: 404 });

  if (params.op === "complete") {
    await prisma.$transaction([
      prisma.withdrawal.update({
        where: { id: w.id },
        data: { status: "COMPLETED", finishedAt: new Date() },
      }),
      prisma.inventory.update({
        where: { id: w.inventoryId },
        data: { status: "WITHDRAWN" },
      }),
    ]);
    return NextResponse.json({ ok: true });
  }

  if (params.op === "fail") {
    // Refund the item value back to the user.
    const credit = toCurrency(w.inventory.priceUSDCents, w.user.currency);
    await prisma.$transaction([
      prisma.withdrawal.update({
        where: { id: w.id },
        data: { status: "FAILED", finishedAt: new Date(), errorMessage: "Refunded by admin" },
      }),
      prisma.inventory.update({
        where: { id: w.inventoryId },
        data: { status: "WITHDRAW_FAILED" },
      }),
      prisma.user.update({
        where: { id: w.userId },
        data: { balanceCents: { increment: credit } },
      }),
      prisma.transaction.create({
        data: {
          userId: w.userId,
          type: "REFUND",
          amountCents: credit,
          currency: w.user.currency,
          description: `Refund for failed withdrawal ${w.customId}`,
          meta: { withdrawalId: w.id },
        },
      }),
    ]);
    return NextResponse.json({ ok: true });
  }

  if (params.op === "retry") {
    if (!w.user.tradeUrl) return NextResponse.json({ error: "trade_url_missing" }, { status: 400 });
    const m = w.user.tradeUrl.match(TRADE_URL_RE);
    if (!m) return NextResponse.json({ error: "trade_url_invalid" }, { status: 400 });
    const marketUnits = Math.round((w.inventory.priceUSDCents / 100) * 1000 * 1.10);
    try {
      const resp = await buyForUser({
        hashName: w.inventory.item.marketHashName,
        maxPriceMarketUnits: marketUnits,
        partner: m[1],
        token: m[2],
        customId: w.customId,
      });
      await prisma.withdrawal.update({
        where: { id: w.id },
        data: {
          status: resp.success ? "PROCESSING" : "FAILED",
          marketStatus: resp.success ? "QUEUED" : "FAILED",
          marketResp: resp.raw as object,
          errorMessage: resp.success ? null : resp.error ?? "buy-for failed",
        },
      });
      return NextResponse.json({ ok: true, success: resp.success });
    } catch (e) {
      if (e instanceof MarketAuthError) {
        return NextResponse.json({ error: "csgo_market_api_key_not_configured" }, { status: 400 });
      }
      return NextResponse.json({ error: "retry_failed" }, { status: 500 });
    }
  }

  return NextResponse.json({ error: "unknown_op" }, { status: 400 });
}
