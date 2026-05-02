"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export function ApiKeysForm({
  hasCsgoKey,
  hasSteamKey,
}: {
  hasCsgoKey: boolean;
  hasSteamKey: boolean;
}) {
  const router = useRouter();
  const [csgoKey, setCsgoKey] = useState("");
  const [steamKey, setSteamKey] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csgoMarketApiKey: csgoKey || undefined,
          steamWebApiKey: steamKey || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed");
        return;
      }
      toast.success("Keys saved");
      setCsgoKey("");
      setSteamKey("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function clearKey(which: "csgo" | "steam") {
    if (!confirm("Clear this API key?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/api-keys?which=${which}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Failed");
        return;
      }
      toast.success("Cleared");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card p-5 space-y-5 max-w-2xl">
      <Field
        label="CSGO Market API key"
        hasKey={hasCsgoKey}
        value={csgoKey}
        onChange={setCsgoKey}
        onClear={() => clearKey("csgo")}
        help="Used for live prices, withdrawals (buy-for) and operator balance. Get yours at market.csgo.com/api."
      />
      <Field
        label="Steam Web API key"
        hasKey={hasSteamKey}
        value={steamKey}
        onChange={setSteamKey}
        onClear={() => clearKey("steam")}
        help="Used to fetch profile name/avatar after Steam OpenID sign-in. Optional — sign-in works without it but won't pull profile info."
      />
      <div className="flex justify-end">
        <button onClick={save} disabled={busy} className="btn-primary">
          {busy ? "Saving…" : "Save keys"}
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  hasKey,
  value,
  onChange,
  onClear,
  help,
}: {
  label: string;
  hasKey: boolean;
  value: string;
  onChange: (v: string) => void;
  onClear: () => void;
  help: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="label mb-0">{label}</label>
        <span className={`text-[10px] uppercase tracking-wider ${hasKey ? "text-emerald-400" : "text-zinc-500"}`}>
          {hasKey ? "configured" : "not set"}
        </span>
      </div>
      <input
        className="input font-mono text-xs"
        placeholder={hasKey ? "•••••••••• (enter new value to overwrite)" : "paste your key"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="text-xs text-zinc-500 mt-1.5">{help}</p>
      {hasKey && (
        <button onClick={onClear} className="text-xs text-red-300 hover:text-red-200 mt-1">
          Clear
        </button>
      )}
    </div>
  );
}
