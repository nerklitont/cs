import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { InventoryList } from "@/components/site/inventory-list";
import { Briefcase, AlertTriangle } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/inventory");
  }

  const items = await prisma.inventory.findMany({
    where: {
      userId: session.user.id,
      status: { in: ["AVAILABLE", "WITHDRAW_PENDING", "WITHDRAWN", "WITHDRAW_FAILED"] },
    },
    orderBy: { createdAt: "desc" },
    include: {
      item: true,
      withdrawal: true,
    },
  });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { tradeUrl: true, currency: true },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-violet-glow/15 grid place-items-center text-violet-glow">
          <Briefcase size={20} />
        </div>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl">Inventory</h1>
          <p className="text-zinc-400 text-sm">Sell skins for balance or withdraw to your Steam account.</p>
        </div>
      </div>

      {!user?.tradeUrl && (
        <Link
          href="/profile"
          className="card p-4 mb-6 flex items-center gap-3 border-amber-500/30 bg-amber-500/5"
        >
          <AlertTriangle className="text-amber-400" size={18} />
          <div className="text-sm">
            <span className="text-amber-300 font-medium">Set your Steam trade URL</span>{" "}
            <span className="text-zinc-400">
              in your profile to enable withdrawals.
            </span>
          </div>
        </Link>
      )}

      <InventoryList
        items={items.map((it) => ({
          id: it.id,
          name: it.item.name,
          imageUrl: it.item.imageUrl,
          rarity: it.item.rarity,
          priceUSDCents: it.priceUSDCents,
          status: it.status,
          withdrawalStatus: it.withdrawal?.status ?? null,
          createdAt: it.createdAt.toISOString(),
        }))}
        currency={user?.currency ?? "USD"}
        hasTradeUrl={Boolean(user?.tradeUrl)}
      />
    </div>
  );
}
