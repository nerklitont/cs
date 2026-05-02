"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

export function ProfileForm({
  tradeUrl: initialTradeUrl,
  currency: initialCurrency,
  clientSeed: initialClientSeed,
}: {
  tradeUrl: string;
  currency: "USD" | "RUB";
  clientSeed: string;
}) {
  const router = useRouter();
  const { update } = useSession();
  const [tradeUrl, setTradeUrl] = useState(initialTradeUrl);
  const [currency, setCurrency] = useState(initialCurrency);
  const [clientSeed, setClientSeed] = useState(initialClientSeed);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tradeUrl, currency, clientSeed }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Save failed");
        return;
      }
      toast.success("Profile saved");
      await update();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card p-5 space-y-4">
      <div className="font-display text-lg">Profile settings</div>
      <div>
        <label className="label">Steam Trade URL</label>
        <input
          type="url"
          className="input"
          placeholder="https://steamcommunity.com/tradeoffer/new/?partner=...&token=..."
          value={tradeUrl}
          onChange={(e) => setTradeUrl(e.target.value)}
        />
        <p className="text-xs text-zinc-500 mt-1">
          Find it in your Steam{" "}
          <a
            target="_blank"
            rel="noreferrer"
            className="text-gold-300 hover:underline"
            href="https://steamcommunity.com/my/tradeoffers/privacy"
          >
            Trade Offer Privacy
          </a>{" "}
          page. Required for skin withdrawals.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="label">Currency</label>
          <select
            className="input"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as "USD" | "RUB")}
          >
            <option value="USD">USD ($)</option>
            <option value="RUB">RUB (₽)</option>
          </select>
        </div>
        <div>
          <label className="label">Client seed (provably fair)</label>
          <input
            className="input"
            value={clientSeed}
            onChange={(e) => setClientSeed(e.target.value)}
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button onClick={save} disabled={saving} className="btn-primary">
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}
