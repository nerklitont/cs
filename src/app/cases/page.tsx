import { prisma } from "@/lib/db";
import { CaseCard } from "@/components/site/case-card";
import { Box } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CasesPage() {
  const cases = await prisma.case.findMany({
    where: { isActive: true },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { priceUSDCents: "asc" }],
    include: {
      items: {
        include: { item: true },
        orderBy: { item: { priceUSDCents: "desc" } },
        take: 4,
      },
    },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-gold-500/15 grid place-items-center text-gold-300">
          <Box size={20} />
        </div>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl">All cases</h1>
          <p className="text-zinc-400 text-sm">{cases.length} cases available</p>
        </div>
      </div>
      {cases.length === 0 ? (
        <div className="card p-12 text-center text-zinc-500">
          No cases yet. Run <code className="text-gold-300">npm run db:seed</code> to populate demo cases.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cases.map((c) => (
            <CaseCard
              key={c.id}
              slug={c.slug}
              name={c.name}
              imageUrl={c.imageUrl}
              priceUSDCents={c.priceUSDCents}
              topItems={c.items.map((ci) => ({
                imageUrl: ci.item.imageUrl,
                rarity: ci.item.rarity,
              }))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
