"use client";

import { useMemo, useRef, useState } from "react";
import { useSession, signIn } from "next-auth/react";
import { motion, useAnimation } from "framer-motion";
import { toast } from "sonner";
import Link from "next/link";
import { rarityColor, rarityLabel, formatPrice } from "@/lib/utils";
import { Lock, Sparkles, Wallet } from "lucide-react";

type Item = {
  id: string;
  caseItemId: string;
  name: string;
  marketHashName: string;
  imageUrl: string;
  rarity: string;
  priceUSDCents: number;
  chance: number;
};

interface Props {
  caseId: string;
  caseSlug: string;
  items: Item[];
  priceUSDCents: number;
}

const REEL_LENGTH = 64;
const ITEM_WIDTH = 160; // px
const POINTER_INDEX = 56; // index within REEL_LENGTH where the pointer lands

function buildReel(items: Item[], result: Item): Item[] {
  // Build a long randomized reel, ensuring the result lands on POINTER_INDEX.
  const reel: Item[] = [];
  for (let i = 0; i < REEL_LENGTH; i++) {
    if (i === POINTER_INDEX) {
      reel.push({ ...result, id: `result-${result.id}` });
    } else {
      const random = items[Math.floor(Math.random() * items.length)];
      reel.push({ ...random, id: `${random.id}-${i}` });
    }
  }
  return reel;
}

export function CaseRouletteClient({ caseSlug, items, priceUSDCents }: Props) {
  const { data: session, status, update: updateSession } = useSession();
  const controls = useAnimation();
  const reelRef = useRef<HTMLDivElement>(null);
  const [reel, setReel] = useState<Item[]>(() => {
    // initial idle reel = random items
    return Array.from({ length: REEL_LENGTH }).map((_, i) => {
      const r = items[Math.floor(Math.random() * Math.max(items.length, 1))];
      return r ? { ...r, id: `idle-${r.id}-${i}` } : ({} as Item);
    });
  });
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<{
    item: Item;
    inventoryId: string;
    serverSeed: string;
    serverSeedHash: string;
    clientSeed: string;
    nonce: number;
    rollValue: number;
  } | null>(null);
  const [demo, setDemo] = useState(false);

  const balance = session?.user?.balanceCents ?? 0;
  const currency = session?.user?.currency ?? "USD";
  const insufficient = useMemo(() => {
    // priceUSDCents always in USD; convert to user currency for comparison.
    const userPriceCents =
      currency === "RUB" ? Math.round(priceUSDCents * 95) : priceUSDCents;
    return balance < userPriceCents;
  }, [balance, currency, priceUSDCents]);

  async function handleOpen(demoSpin = false) {
    if (spinning) return;
    if (!demoSpin && status !== "authenticated") {
      signIn();
      return;
    }
    setSpinning(true);
    setResult(null);
    setDemo(demoSpin);

    try {
      const res = await fetch(`/api/cases/${caseSlug}/open`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demo: demoSpin }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to open case");
        setSpinning(false);
        return;
      }
      const winning = items.find((i) => i.id === data.itemId) ?? items[0];
      const newReel = buildReel(items, winning);
      setReel(newReel);

      const targetX = -(POINTER_INDEX * ITEM_WIDTH - 0.5 * ITEM_WIDTH);
      const jitter = (Math.random() - 0.5) * (ITEM_WIDTH * 0.3);
      controls.set({ x: 0 });
      await controls.start({
        x: targetX + jitter,
        transition: { duration: 6.5, ease: [0.16, 0.84, 0.32, 1] },
      });

      setResult({
        item: winning,
        inventoryId: data.inventoryId ?? "",
        serverSeed: data.serverSeed,
        serverSeedHash: data.serverSeedHash,
        clientSeed: data.clientSeed,
        nonce: data.nonce,
        rollValue: data.rollValue,
      });
      if (!demoSpin) {
        await updateSession();
      }
    } catch (e) {
      console.error(e);
      toast.error("Network error opening case");
    } finally {
      setSpinning(false);
    }
  }

  async function handleSell() {
    if (!result?.inventoryId) return;
    const res = await fetch(`/api/inventory/${result.inventoryId}/sell`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Failed to sell");
      return;
    }
    toast.success(`Sold for ${formatPrice(data.creditedCents, data.currency)}`);
    setResult(null);
    await updateSession();
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="font-display text-lg">Roulette</div>
        <Link href="/provably-fair" className="text-xs text-zinc-400 hover:text-gold-300">
          Provably fair
        </Link>
      </div>

      <div className="relative h-44 sm:h-48 rounded-xl bg-bg-surface2 border border-bg-line overflow-hidden">
        <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-bg-surface2 to-transparent z-10 pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-bg-surface2 to-transparent z-10 pointer-events-none" />
        <div className="roulette-pointer" />
        <div className="roulette-pointer roulette-pointer-bottom" />

        <div className="absolute inset-y-0 left-1/2 w-[2px] bg-gold-400/70 shadow-[0_0_12px_rgba(234,166,33,0.8)]" />

        <motion.div
          ref={reelRef}
          animate={controls}
          className="absolute inset-y-0 flex items-center"
          style={{ left: "50%" }}
        >
          {reel.map((it) => (
            <div
              key={it.id}
              className="shrink-0 px-2"
              style={{ width: ITEM_WIDTH }}
            >
              <div
                className="relative rounded-xl bg-bg-surface border border-bg-line p-3 h-36 flex flex-col items-center justify-center"
                style={{ boxShadow: `inset 0 -3px 0 ${rarityColor(it.rarity)}80` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={it.imageUrl}
                  alt=""
                  className="h-20 object-contain"
                />
                <div className="text-[10px] text-zinc-300 mt-1 line-clamp-1 w-full text-center">
                  {it.name}
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      {result ? (
        <div className="mt-5 animate-fade-in">
          <div
            className="rounded-xl border p-5 flex items-center gap-4"
            style={{
              borderColor: `${rarityColor(result.item.rarity)}66`,
              background: `linear-gradient(180deg, ${rarityColor(result.item.rarity)}1a, transparent)`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={result.item.imageUrl}
              alt=""
              className="w-24 h-24 object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.4)]"
            />
            <div className="flex-1">
              <div
                className="text-[11px] uppercase tracking-wider"
                style={{ color: rarityColor(result.item.rarity) }}
              >
                {rarityLabel(result.item.rarity)} {demo && "· demo"}
              </div>
              <div className="text-white font-medium mt-0.5">{result.item.name}</div>
              <div className="text-gold-300 mt-1 font-display">
                {formatPrice(result.item.priceUSDCents)}
              </div>
            </div>
            {!demo && result.inventoryId && (
              <div className="flex flex-col gap-2">
                <button onClick={handleSell} className="btn-primary">
                  Sell · {formatPrice(result.item.priceUSDCents)}
                </button>
                <Link href="/inventory" className="btn-secondary text-xs">
                  Inventory
                </Link>
              </div>
            )}
          </div>
          <details className="mt-3 text-xs text-zinc-400">
            <summary className="cursor-pointer hover:text-zinc-200">Provably fair details</summary>
            <div className="mt-2 space-y-1 font-mono text-[11px] break-all">
              <div>server_seed_hash: {result.serverSeedHash}</div>
              <div>server_seed: {result.serverSeed}</div>
              <div>client_seed: {result.clientSeed}</div>
              <div>nonce: {result.nonce}</div>
              <div>roll: {result.rollValue}</div>
            </div>
          </details>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap gap-3 items-center">
          <button
            onClick={() => handleOpen(false)}
            disabled={spinning || (status === "authenticated" && insufficient)}
            className="btn-primary text-base px-5 py-3"
          >
            {status !== "authenticated" ? (
              <>
                <Lock size={16} /> Sign in to open
              </>
            ) : insufficient ? (
              <>
                <Wallet size={16} /> Top up to open · {formatPrice(priceUSDCents)}
              </>
            ) : (
              <>
                <Sparkles size={16} /> Open · {formatPrice(priceUSDCents)}
              </>
            )}
          </button>
          <button
            onClick={() => handleOpen(true)}
            disabled={spinning}
            className="btn-secondary"
          >
            Demo spin
          </button>
        </div>
      )}
    </div>
  );
}
