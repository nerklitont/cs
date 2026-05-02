import { prisma } from "@/lib/db";
import { AdminWithdrawals } from "@/components/admin/withdrawals-client";

export const dynamic = "force-dynamic";

export default async function AdminWithdrawalsPage() {
  const items = await prisma.withdrawal.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { username: true, email: true, steamId: true, tradeUrl: true } },
      inventory: { include: { item: true } },
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl">Withdrawals</h1>
      <AdminWithdrawals
        rows={items.map((w) => ({
          id: w.id,
          customId: w.customId,
          status: w.status,
          createdAt: w.createdAt.toISOString(),
          user:
            w.user.username ??
            w.user.email ??
            w.user.steamId ??
            "—",
          tradeUrl: w.user.tradeUrl,
          item: w.inventory.item.name,
          itemImage: w.inventory.item.imageUrl,
          priceUSDCents: w.inventory.priceUSDCents,
          marketHashName: w.inventory.item.marketHashName,
        }))}
      />
    </div>
  );
}
