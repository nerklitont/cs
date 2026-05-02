import Link from "next/link";
import { formatPrice, rarityColor } from "@/lib/utils";

export function CaseCard({
  slug,
  name,
  imageUrl,
  priceUSDCents,
  topItems,
}: {
  slug: string;
  name: string;
  imageUrl: string;
  priceUSDCents: number;
  topItems: { imageUrl: string; rarity: string }[];
}) {
  return (
    <Link
      href={`/cases/${slug}`}
      className="group relative card overflow-hidden hover:border-gold-500/40 transition-all"
    >
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-gold-500/10 to-transparent pointer-events-none" />
      <div className="relative aspect-[4/3] flex items-center justify-center p-6">
        <div className="absolute inset-0 grid grid-cols-3 gap-1 p-3 opacity-30 blur-[2px] group-hover:opacity-40 transition-opacity">
          {topItems.slice(0, 3).map((it, i) => (
            <div
              key={i}
              className="rounded-lg"
              style={{ background: `linear-gradient(180deg, ${rarityColor(it.rarity)}30, transparent)` }}
            />
          ))}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={name}
          className="relative max-h-full max-w-full object-contain drop-shadow-[0_10px_24px_rgba(234,166,33,0.3)] group-hover:scale-105 transition-transform"
        />
      </div>
      <div className="p-4 pt-0">
        <div className="text-sm font-medium text-white truncate">{name}</div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-gold-300 font-display text-base">
            {formatPrice(priceUSDCents, "USD")}
          </span>
          <span className="text-xs text-zinc-500 group-hover:text-gold-300 transition-colors">
            Open →
          </span>
        </div>
      </div>
    </Link>
  );
}
