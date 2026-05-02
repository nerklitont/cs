import Link from "next/link";
import { prisma } from "@/lib/db";
import { CaseCard } from "@/components/site/case-card";
import { Sparkles, ShieldCheck, Box, Zap } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featuredCases = await prisma.case.findMany({
    where: { isActive: true },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    take: 8,
    include: {
      items: {
        include: { item: true },
        orderBy: { item: { priceUSDCents: "desc" } },
        take: 5,
      },
    },
  });

  const stats = await prisma.$transaction([
    prisma.user.count(),
    prisma.roll.count({ where: { type: "CASE" } }),
    prisma.withdrawal.count({ where: { status: "COMPLETED" } }),
  ]);
  const [users, opens, withdrawals] = stats;

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-hero-gradient" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-12 lg:pt-24 lg:pb-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="animate-slide-up">
              <span className="chip border-gold-500/30 bg-gold-500/10 text-gold-200">
                <Sparkles size={12} /> Premium CS2 cases
              </span>
              <h1 className="mt-5 font-display text-4xl sm:text-5xl lg:text-6xl tracking-wide leading-tight">
                Open. Upgrade.{" "}
                <span className="bg-gradient-to-r from-gold-300 via-gold-400 to-gold-200 bg-clip-text text-transparent">
                  Withdraw.
                </span>
              </h1>
              <p className="mt-5 text-lg text-zinc-400 max-w-xl leading-relaxed">
                Top-tier CS2 cases with provably fair drops, instant upgrades and direct
                Steam withdrawals via market.csgo.com.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/cases" className="btn-primary text-base px-5 py-3">
                  <Box size={18} /> Open cases
                </Link>
                <Link href="/upgrade" className="btn-secondary text-base px-5 py-3">
                  <Sparkles size={18} /> Upgrade skins
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-6 text-sm">
                <Stat label="Players" value={users.toLocaleString()} />
                <Stat label="Cases opened" value={opens.toLocaleString()} />
                <Stat label="Withdrawals" value={withdrawals.toLocaleString()} />
              </div>
            </div>
            <div className="relative">
              <div className="absolute -inset-12 bg-gradient-to-br from-gold-500/15 via-violet-glow/10 to-transparent rounded-full blur-3xl" />
              <div className="relative grid grid-cols-3 gap-3">
                {featuredCases.slice(0, 6).map((c, i) => (
                  <div
                    key={c.id}
                    className={`gradient-border rounded-2xl ${i % 2 === 0 ? "translate-y-2" : "-translate-y-2"} hover:translate-y-0 transition-transform`}
                  >
                    <Link href={`/cases/${c.slug}`} className="block p-3 rounded-2xl hover:bg-white/5 transition-colors">
                      <div className="aspect-square relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={c.imageUrl}
                          alt={c.name}
                          className="absolute inset-0 w-full h-full object-contain drop-shadow-[0_8px_24px_rgba(234,166,33,0.3)]"
                        />
                      </div>
                      <div className="text-center text-xs mt-2 text-zinc-300 truncate">
                        {c.name}
                      </div>
                    </Link>
                  </div>
                ))}
                {featuredCases.length === 0 &&
                  Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="aspect-square gradient-border rounded-2xl bg-bg-surface2 grid place-items-center text-zinc-600"
                    >
                      <Box size={32} />
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <Feature
            icon={<ShieldCheck size={20} />}
            title="Provably fair"
            text="Every roll is HMAC-SHA256 signed. Verify your drops on-chain-style transparency."
          />
          <Feature
            icon={<Zap size={20} />}
            title="Instant withdraw"
            text="Skins delivered directly to your Steam via market.csgo.com — no broker delays."
          />
          <Feature
            icon={<Sparkles size={20} />}
            title="Real CS2 prices"
            text="Live market prices for every skin. No phantom values or hidden adjustments."
          />
        </div>
      </section>

      {/* CASES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl">Featured cases</h2>
            <p className="text-zinc-400 text-sm mt-1">Our hottest cases right now.</p>
          </div>
          <Link href="/cases" className="text-sm text-gold-300 hover:text-gold-200">
            View all →
          </Link>
        </div>
        {featuredCases.length === 0 ? (
          <div className="card p-10 text-center text-zinc-500">
            No cases available yet. Run <code>npm run db:seed</code> to populate demo cases.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredCases.map((c) => (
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
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-2xl font-display text-white">{value}</div>
      <div className="text-xs uppercase tracking-wider text-zinc-500">{label}</div>
    </div>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-9 h-9 rounded-xl bg-gold-500/15 text-gold-300 grid place-items-center">
          {icon}
        </div>
        <div className="font-display tracking-wide">{title}</div>
      </div>
      <p className="text-sm text-zinc-400">{text}</p>
    </div>
  );
}
