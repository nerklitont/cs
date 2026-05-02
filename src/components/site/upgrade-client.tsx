"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion, useAnimation } from "framer-motion";
import { toast } from "sonner";
import { rarityColor, rarityLabel, formatPrice, cn } from "@/lib/utils";
import { Sparkles, Check, X, Search } from "lucide-react";

type InvItem = {
  id: string;
  name: string;
  imageUrl: string;
  rarity: string;
  priceUSDCents: number;
};

type CatalogItem = InvItem;

const HOUSE_EDGE = 0.05;

export function UpgradeClient({
  inventory,
  items,
}: {
  inventory: InvItem[];
  items: CatalogItem[];
}) {
  const router = useRouter();
  const { update } = useSession();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [target, setTarget] = useState<CatalogItem | null>(null);
  const [search, setSearch] = useState("");
  const [spinning, setSpinning] = useState(false);
  const controls = useAnimation();
  const [result, setResult] = useState<null | {
    win: boolean;
    rollValue: number;
    threshold: number;
    serverSeed: string;
    serverSeedHash: string;
  }>(null);

  const inputUSDCents = useMemo(() => {
    let s = 0;
    for (const id of selected) {
      const it = inventory.find((i) => i.id === id);
      if (it) s += it.priceUSDCents;
    }
    return s;
  }, [selected, inventory]);

  const chance = useMemo(() => {
    if (!target || target.priceUSDCents <= 0 || inputUSDCents <= 0) return 0;
    const raw = (inputUSDCents / target.priceUSDCents) * (1 - HOUSE_EDGE);
    return Math.max(0.005, Math.min(0.95, raw));
  }, [target, inputUSDCents]);

  const filteredCatalog = useMemo(() => {
    const q = search.toLowerCase().trim();
    return items
      .filter((i) => i.priceUSDCents > inputUSDCents)
      .filter((i) => !q || i.name.toLowerCase().includes(q))
      .slice(0, 60);
  }, [items, search, inputUSDCents]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    if (target) setResult(null);
  }

  async function spin() {
    if (!target || selected.size === 0 || spinning) return;
    setSpinning(true);
    setResult(null);

    // Wheel rotation: green slice = chance * 360deg, rest = red.
    // We'll rotate the dial pointer so it lands inside or outside the green arc.
    // Actually we'll rotate the wheel underneath a fixed top pointer.
    try {
      const res = await fetch("/api/upgrade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inputInventoryIds: [...selected],
          targetItemId: target.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed");
        setSpinning(false);
        return;
      }

      // Map roll [0..R) to angle 0..360.
      // Green region is [0, chance*360). Pointer at top (angle 0).
      // We rotate the wheel by -rollAngle so the slice that contains rollAngle
      // sits under the pointer.
      const angle = (data.rollValue / data.range) * 360;
      const fullSpins = 6 * 360;
      const targetRotation = fullSpins + angle;
      controls.set({ rotate: 0 });
      await controls.start({
        rotate: targetRotation,
        transition: { duration: 5.5, ease: [0.16, 0.84, 0.32, 1] },
      });
      setResult({
        win: data.win,
        rollValue: data.rollValue,
        threshold: data.threshold,
        serverSeed: data.serverSeed,
        serverSeedHash: data.serverSeedHash,
      });
      if (data.win) {
        toast.success(`Upgraded! You got ${target.name}`);
      } else {
        toast("No luck this time", { description: "Selected skins consumed." });
      }
      setSelected(new Set());
      await update();
      router.refresh();
    } catch (e) {
      console.error(e);
      toast.error("Upgrade failed");
    } finally {
      setSpinning(false);
    }
  }

  const wheelGreenDeg = chance * 360;

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-6">
      {/* Left: input + target + wheel */}
      <div className="space-y-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="font-display text-lg">Your selection</div>
            <div className="text-sm text-zinc-400">
              <span className="text-gold-300">{formatPrice(inputUSDCents)}</span>
              <span className="mx-2">·</span>
              <span>{selected.size} item{selected.size === 1 ? "" : "s"}</span>
            </div>
          </div>
          {inventory.length === 0 ? (
            <div className="text-sm text-zinc-500 text-center py-8">
              You have no skins yet — open some cases first.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-2 max-h-72 overflow-auto pr-1">
              {inventory.map((it) => {
                const active = selected.has(it.id);
                return (
                  <button
                    key={it.id}
                    onClick={() => toggle(it.id)}
                    className={cn(
                      "relative rounded-xl border p-2 transition-all",
                      active
                        ? "border-gold-400/70 bg-gold-500/10 shadow-neon-gold"
                        : "border-bg-line bg-bg-surface2 hover:border-bg-line/80",
                    )}
                    style={{
                      boxShadow: active ? undefined : `inset 0 -2px 0 ${rarityColor(it.rarity)}80`,
                    }}
                  >
                    <div className="aspect-square">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={it.imageUrl} alt="" className="w-full h-full object-contain" />
                    </div>
                    <div className="text-[10px] text-zinc-300 truncate mt-1">{it.name}</div>
                    <div className="text-[10px] text-gold-300">{formatPrice(it.priceUSDCents)}</div>
                    {active && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gold-400 grid place-items-center">
                        <Check size={12} className="text-black" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Wheel */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="font-display text-lg">Multiplier wheel</div>
            <div className="text-sm">
              <span className="text-zinc-400">Chance: </span>
              <span className="text-gold-300 font-medium">
                {(chance * 100).toFixed(2)}%
              </span>
            </div>
          </div>

          <div className="relative w-full max-w-[420px] aspect-square mx-auto">
            <div className="absolute inset-0 grid place-items-center">
              <motion.div
                animate={controls}
                className="relative w-full h-full rounded-full"
                style={{
                  background: `conic-gradient(from 0deg, #34d399 0deg ${wheelGreenDeg}deg, #1f2937 ${wheelGreenDeg}deg 360deg)`,
                  boxShadow:
                    "inset 0 0 0 6px #11111c, 0 0 60px rgba(124,92,255,0.15)",
                }}
              >
                <div className="absolute inset-[10%] rounded-full bg-bg-surface flex items-center justify-center">
                  <div className="text-center">
                    <div className="font-display text-3xl text-gold-300">
                      {(chance * 100).toFixed(2)}%
                    </div>
                    <div className="text-xs text-zinc-500 mt-1">success chance</div>
                  </div>
                </div>
              </motion.div>
            </div>
            {/* Top pointer */}
            <div className="absolute top-[-4px] left-1/2 -translate-x-1/2 z-10">
              <div className="w-0 h-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-gold-300 drop-shadow-[0_0_10px_rgba(234,166,33,0.8)]" />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              onClick={spin}
              disabled={!target || selected.size === 0 || spinning}
              className="btn-primary text-base px-6 py-3"
            >
              <Sparkles size={16} />
              {spinning ? "Rolling…" : "Upgrade"}
            </button>
          </div>

          {result && (
            <div
              className={cn(
                "mt-4 rounded-xl border p-4 text-sm flex items-center gap-3",
                result.win
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                  : "border-red-500/40 bg-red-500/10 text-red-200",
              )}
            >
              {result.win ? <Check size={18} /> : <X size={18} />}
              {result.win
                ? "You upgraded successfully — added to your inventory."
                : "Upgrade failed — selected items consumed."}
              <details className="ml-auto text-xs text-zinc-300/80">
                <summary className="cursor-pointer">Verify</summary>
                <div className="mt-2 font-mono break-all">
                  hash: {result.serverSeedHash}
                  <br />
                  seed: {result.serverSeed}
                  <br />
                  roll: {result.rollValue} / threshold: {result.threshold}
                </div>
              </details>
            </div>
          )}
        </div>
      </div>

      {/* Right: target picker */}
      <aside className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="font-display text-lg">Target</div>
          {target && (
            <button onClick={() => setTarget(null)} className="text-xs text-zinc-400 hover:text-white">
              Clear
            </button>
          )}
        </div>

        {target && (
          <div
            className="rounded-xl border p-3 mb-3"
            style={{
              borderColor: `${rarityColor(target.rarity)}66`,
              background: `linear-gradient(180deg, ${rarityColor(target.rarity)}15, transparent)`,
            }}
          >
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={target.imageUrl} alt="" className="w-16 h-16 object-contain" />
              <div className="min-w-0">
                <div
                  className="text-[10px] uppercase tracking-wider"
                  style={{ color: rarityColor(target.rarity) }}
                >
                  {rarityLabel(target.rarity)}
                </div>
                <div className="text-sm text-white truncate">{target.name}</div>
                <div className="text-xs text-gold-300">
                  {formatPrice(target.priceUSDCents)}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="relative mb-3">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={inputUSDCents > 0 ? "Search target skin…" : "Select skins first"}
            disabled={inputUSDCents === 0}
            className="input pl-9"
          />
        </div>

        <div className="space-y-1.5 max-h-[420px] overflow-auto pr-1">
          {filteredCatalog.length === 0 && (
            <div className="text-xs text-zinc-500 text-center py-4">
              {inputUSDCents === 0 ? "Pick at least one skin to see targets." : "No matching items."}
            </div>
          )}
          {filteredCatalog.map((it) => {
            const mult = it.priceUSDCents / Math.max(inputUSDCents, 1);
            return (
              <button
                key={it.id}
                onClick={() => {
                  setTarget(it);
                  setResult(null);
                }}
                className={cn(
                  "w-full flex items-center gap-3 rounded-lg p-2 transition-colors text-left",
                  target?.id === it.id
                    ? "bg-bg-card border border-gold-500/30"
                    : "hover:bg-bg-surface2",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.imageUrl} alt="" className="w-10 h-10 object-contain shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] truncate text-zinc-200">{it.name}</div>
                  <div className="text-[10px]" style={{ color: rarityColor(it.rarity) }}>
                    {rarityLabel(it.rarity)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-gold-300">{formatPrice(it.priceUSDCents)}</div>
                  <div className="text-[10px] text-zinc-500">×{mult.toFixed(2)}</div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
