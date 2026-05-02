import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { buyForUser, MarketAuthError } from "@/lib/csgo-market";
import { nanoid } from "nanoid";

const TRADE_URL_RE = /^https:\/\/steamcommunity\.com\/tradeoffer\/new\/\?partner=(\d+)&token=([A-Za-z0-9_-]+)$/;

function parseTradeUrl(url: string): { partner: string; token: string } | null {
  const m = url.match(TRADE_URL_RE);
  if (!m) return null;
  return { partner: m[1], token: m[2] };
}

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const inv = await prisma.inventory.findUnique({
    where: { id: params.id },
    include: { item: true },
  });
  if (!inv || inv.userId !== session.user.id) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (inv.status !== "AVAILABLE") {
    return NextResponse.json({ error: "not_available" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user?.tradeUrl) {
    return NextResponse.json({ error: "trade_url_missing" }, { status: 400 });
  }
  const td = parseTradeUrl(user.tradeUrl);
  if (!td) return NextResponse.json({ error: "trade_url_invalid" }, { status: 400 });

  const customId = nanoid(24);

  // Mark inventory as pending and create withdrawal record up-front.
  await prisma.$transaction(async (tx) => {
    await tx.inventory.update({
      where: { id: inv.id },
      data: { status: "WITHDRAW_PENDING" },
    });
    await tx.withdrawal.create({
      data: {
        userId: user.id,
        inventoryId: inv.id,
        customId,
        status: "CREATED",
      },
    });
  });

  // Try to buy & ship through CSGO Market. If no API key, leave queued.
  // Market price API uses a "main currency" cents-like format — buy-for accepts a
  // max price; we set 110% of our snapshot as the cap.
  // 1 USD = 1000 in their API (so 1.50 USD => 1500). Our cents are 100 per USD.
  const marketUnits = Math.round((inv.priceUSDCents / 100) * 1000 * 1.10);

  try {
    const resp = await buyForUser({
      hashName: inv.item.marketHashName,
      maxPriceMarketUnits: marketUnits,
      partner: td.partner,
      token: td.token,
      customId,
    });

    if (resp.success) {
      await prisma.withdrawal.update({
        where: { customId },
        data: {
          status: "PROCESSING",
          marketStatus: "QUEUED",
          marketResp: resp.raw as object,
        },
      });
      return NextResponse.json({ ok: true, customId });
    } else {
      // Failure: revert inventory and mark withdrawal failed (refund user item).
      await prisma.$transaction([
        prisma.inventory.update({
          where: { id: inv.id },
          data: { status: "AVAILABLE" },
        }),
        prisma.withdrawal.update({
          where: { customId },
          data: {
            status: "FAILED",
            errorMessage: resp.error ?? "buy-for failed",
            marketResp: resp.raw as object,
          },
        }),
      ]);
      return NextResponse.json({ error: resp.error ?? "buy_failed" }, { status: 400 });
    }
  } catch (e) {
    if (e instanceof MarketAuthError) {
      // No API key configured: leave the withdrawal in CREATED state
      // for an operator to manually fulfil from the admin panel.
      return NextResponse.json({
        ok: true,
        customId,
        warning: "market_api_key_not_configured",
        message: "Withdrawal queued. Operator must configure CSGO Market API key.",
      });
    }
    await prisma.$transaction([
      prisma.inventory.update({ where: { id: inv.id }, data: { status: "AVAILABLE" } }),
      prisma.withdrawal.update({
        where: { customId },
        data: {
          status: "FAILED",
          errorMessage: e instanceof Error ? e.message : "unknown",
        },
      }),
    ]);
    return NextResponse.json({ error: "withdraw_failed" }, { status: 500 });
  }
}
