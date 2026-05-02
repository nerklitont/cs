"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export function SettingsForm({
  houseEdge: initialHouseEdge,
  announcement: initialAnnouncement,
}: {
  houseEdge: string;
  announcement: string;
}) {
  const router = useRouter();
  const [houseEdge, setHouseEdge] = useState(initialHouseEdge);
  const [announcement, setAnnouncement] = useState(initialAnnouncement);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ houseEdge, announcement }),
      });
      if (!res.ok) {
        toast.error("Failed");
        return;
      }
      toast.success("Saved");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card p-5 space-y-4 max-w-2xl">
      <div>
        <label className="label">Upgrade house edge</label>
        <input
          className="input"
          value={houseEdge}
          onChange={(e) => setHouseEdge(e.target.value)}
          placeholder="0.05"
        />
        <p className="text-xs text-zinc-500 mt-1">
          Decimal between 0 and 1. e.g. 0.05 = 5% house edge on every upgrade.
        </p>
      </div>
      <div>
        <label className="label">Site announcement</label>
        <textarea
          className="input min-h-[80px]"
          value={announcement}
          onChange={(e) => setAnnouncement(e.target.value)}
          placeholder="Optional — shown as a banner site-wide."
        />
      </div>
      <div className="flex justify-end">
        <button onClick={save} disabled={busy} className="btn-primary">
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
