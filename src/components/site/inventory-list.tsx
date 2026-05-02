"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { rarityColor, rarityLabel, formatPrice, toCurrency } from "@/lib/utils";
import { Send, DollarSign, Box, CheckCircle2, Clock, XCircle } from "lucide-react";

type InvItem = {
  id: string;
  name: string;
  imageUrl: string;
  rarity: string;
  priceUSDCents: number;
  status: string;
  withdrawalStatus: string | null;
  createdAt: string;
};

export function InventoryList({
  items,
  currency,
  hasTradeUrl,
}: {
  items: InvItem[];
  currency: "USD" | "RUB";
  hasTradeUrl: boolean;
}) {
  const router = useRouter();
  const { update } = useSession();
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (items.length === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="mx-auto w-12 h-12 rounded-xl bg-bg-surface2 grid place-items-center text-zinc-500 mb-3">
          <Box size={20} />
        </div>
        <div className="text-zinc-300">No skins yet.</div>
        <p className="text-zinc-500 text-sm mt-1">Open some cases to fill your inventory.</p>
      </div>
    );
  }

  async function sell(id: string) {
    setBusy(id);
    try {
      const res = await fetch(`/api/inventory/${id}/sell`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed");
        return;
      }
      toast.success(`Sold for ${formatPrice(data.creditedCents, data.currency)}`);
      await update();
      startTransition(() => router.refresh());
    } finally {
      setBusy(null);
    }
  }

  async function withdraw(id: string) {
    if (!hasTradeUrl) {
      toast.error("Please set your Steam trade URL in profile first");
      return;
    }
    setBusy(id);
    try {
      const res = await fetch(`/api/inventory/${id}/withdraw`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed");
        return;
      }
      toast.success("Withdrawal queued — track it in your inventory");
      startTransition(() => router.refresh());
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {items.map((it) => {
        const userPriceCents =
          currency === "RUB" ? toCurrency(it.priceUSDCents, "RUB") : it.priceUSDCents;
        const isAvailable = it.status === "AVAILABLE";
        const isPending = it.status === "WITHDRAW_PENDING";
        const isWithdrawn = it.status === "WITHDRAWN";
        const isFailed = it.status === "WITHDRAW_FAILED";
        const isSold = it.status === "SOLD";
        return (
          <div
            key={it.id}
            className="card p-4 relative overflow-hidden flex flex-col"
          >
            <div
              className="absolute inset-x-0 top-0 h-1"
              style={{ background: rarityColor(it.rarity) }}
            />
            <div className="aspect-square relative mb-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={it.imageUrl}
                alt={it.name}
                className="absolute inset-0 w-full h-full object-contain"
              />
            </div>
            <div
              className="text-[10px] uppercase tracking-wider"
              style={{ color: rarityColor(it.rarity) }}
            >
              {rarityLabel(it.rarity)}
            </div>
            <div className="text-xs text-zinc-200 line-clamp-2 h-8 mt-1">{it.name}</div>
            <div className="text-gold-300 text-sm mt-1">{formatPrice(userPriceCents, currency)}</div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                disabled={!isAvailable || busy === it.id || pending}
                onClick={() => sell(it.id)}
                className="btn-secondary text-xs px-2 py-2"
              >
                <DollarSign size={14} /> Sell
              </button>
              <button
                disabled={!isAvailable || busy === it.id || pending}
                onClick={() => withdraw(it.id)}
                className="btn-primary text-xs px-2 py-2"
              >
                <Send size={14} /> Get
              </button>
            </div>

            {(isPending || isWithdrawn || isFailed || isSold) && (
              <div className="mt-3 flex items-center justify-center gap-2 text-xs">
                {isPending && (
                  <span className="text-amber-300 flex items-center gap-1.5">
                    <Clock size={12} /> Pending withdrawal
                  </span>
                )}
                {isWithdrawn && (
                  <span className="text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 size={12} /> Sent to Steam
                  </span>
                )}
                {isFailed && (
                  <span className="text-red-400 flex items-center gap-1.5">
                    <XCircle size={12} /> Withdraw failed
                  </span>
                )}
                {isSold && <span className="text-zinc-500">Sold</span>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
