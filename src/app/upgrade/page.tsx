import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { UpgradeClient } from "@/components/site/upgrade-client";

export const dynamic = "force-dynamic";

export default async function UpgradePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/upgrade");

  const [inv, items] = await Promise.all([
    prisma.inventory.findMany({
      where: { userId: session.user.id, status: "AVAILABLE" },
      include: { item: true },
      orderBy: { priceUSDCents: "desc" },
      take: 200,
    }),
    prisma.item.findMany({
      where: { isActive: true, priceUSDCents: { gt: 0 } },
      orderBy: { priceUSDCents: "asc" },
      take: 1000,
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-3xl mb-1">Upgrade</h1>
      <p className="text-zinc-400 text-sm mb-8">
        Combine items from your inventory and gamble for a higher-value skin.
      </p>
      <UpgradeClient
        inventory={inv.map((i) => ({
          id: i.id,
          name: i.item.name,
          imageUrl: i.item.imageUrl,
          rarity: i.item.rarity,
          priceUSDCents: i.priceUSDCents,
        }))}
        items={items.map((i) => ({
          id: i.id,
          name: i.name,
          imageUrl: i.imageUrl,
          rarity: i.rarity,
          priceUSDCents: i.priceUSDCents,
        }))}
      />
    </div>
  );
}
