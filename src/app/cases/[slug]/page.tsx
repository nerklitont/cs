import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import { CaseRouletteClient } from "@/components/site/case-roulette";
import { rarityColor, rarityLabel, formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface Params {
  params: { slug: string };
}

export default async function CasePage({ params }: Params) {
  const c = await prisma.case.findUnique({
    where: { slug: params.slug },
    include: {
      items: {
        include: { item: true },
      },
    },
  });
  if (!c || !c.isActive) return notFound();

  const totalWeight = c.items.reduce((acc, ci) => acc + ci.weight, 0);
  const items = c.items
    .map((ci) => ({
      id: ci.item.id,
      caseItemId: ci.id,
      name: ci.item.name,
      marketHashName: ci.item.marketHashName,
      imageUrl: ci.item.imageUrl,
      rarity: ci.item.rarity,
      priceUSDCents: ci.item.priceUSDCents,
      chance: ci.weight / totalWeight,
    }))
    .sort((a, b) => b.priceUSDCents - a.priceUSDCents);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="grid lg:grid-cols-[280px_1fr] gap-8 items-start">
        <div className="card p-5">
          <div className="aspect-square relative rounded-xl bg-bg-surface2/40 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={c.imageUrl}
              alt={c.name}
              className="absolute inset-0 w-full h-full object-contain p-6 drop-shadow-[0_10px_30px_rgba(234,166,33,0.3)]"
            />
          </div>
          <h1 className="mt-4 font-display text-xl text-white">{c.name}</h1>
          {c.description && <p className="text-sm text-zinc-400 mt-1">{c.description}</p>}
          <div className="mt-4 flex items-center justify-between">
            <span className="text-zinc-500 text-xs uppercase tracking-wider">Price</span>
            <span className="font-display text-2xl text-gold-300">
              {formatPrice(c.priceUSDCents)}
            </span>
          </div>
        </div>

        <div>
          <CaseRouletteClient
            caseId={c.id}
            caseSlug={c.slug}
            items={items}
            priceUSDCents={c.priceUSDCents}
          />
        </div>
      </div>

      <section className="mt-12">
        <h2 className="font-display text-xl mb-4">Contents</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {items.map((it) => (
            <div
              key={it.id}
              className="card p-3 relative overflow-hidden hover:border-bg-line/80 transition-colors"
            >
              <div
                className="absolute inset-x-0 top-0 h-1 rounded-t-2xl"
                style={{ background: rarityColor(it.rarity) }}
              />
              <div className="aspect-square relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={it.imageUrl}
                  alt={it.name}
                  className="absolute inset-0 w-full h-full object-contain"
                />
              </div>
              <div
                className="text-[11px] uppercase tracking-wider mt-2"
                style={{ color: rarityColor(it.rarity) }}
              >
                {rarityLabel(it.rarity)}
              </div>
              <div className="text-xs text-zinc-200 mt-1 line-clamp-2 h-8">{it.name}</div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-gold-300 text-xs font-medium">
                  {formatPrice(it.priceUSDCents)}
                </span>
                <span className="text-[10px] text-zinc-500">
                  {(it.chance * 100).toFixed(it.chance < 0.001 ? 4 : 2)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
