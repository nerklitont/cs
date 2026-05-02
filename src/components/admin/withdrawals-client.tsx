"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { formatPrice } from "@/lib/utils";

type Row = {
  id: string;
  customId: string;
  status: string;
  createdAt: string;
  user: string;
  tradeUrl: string | null;
  item: string;
  itemImage: string;
  priceUSDCents: number;
  marketHashName: string;
};

export function AdminWithdrawals({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function action(id: string, op: "retry" | "complete" | "fail") {
    setBusy(id);
    try {
      const res = await fetch(`/api/admin/withdrawals/${id}/${op}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed");
        return;
      }
      toast.success(`Action: ${op}`);
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  if (rows.length === 0) {
    return <div className="card p-12 text-center text-zinc-500">No withdrawals yet.</div>;
  }

  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-bg-surface2 text-zinc-400">
          <tr>
            <th className="text-left px-4 py-2">User</th>
            <th className="text-left px-4 py-2">Item</th>
            <th className="text-right px-4 py-2">Price</th>
            <th className="text-left px-4 py-2">Status</th>
            <th className="text-left px-4 py-2">Created</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-bg-line align-top">
              <td className="px-4 py-3 text-zinc-200">
                {r.user}
                {r.tradeUrl && (
                  <div className="text-[10px] text-zinc-500 break-all max-w-[220px]">
                    {r.tradeUrl}
                  </div>
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.itemImage} alt="" className="w-10 h-10 object-contain" />
                  <div>
                    <div className="text-white">{r.item}</div>
                    <div className="text-[10px] text-zinc-500 break-all max-w-[260px]">{r.marketHashName}</div>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-right text-gold-300">{formatPrice(r.priceUSDCents)}</td>
              <td className="px-4 py-3 text-zinc-300">{r.status}</td>
              <td className="px-4 py-3 text-zinc-500">{new Date(r.createdAt).toLocaleString()}</td>
              <td className="px-4 py-3 text-right space-y-1">
                <button
                  className="btn-secondary text-xs px-2 py-1.5 w-full"
                  onClick={() => action(r.id, "retry")}
                  disabled={busy === r.id}
                >
                  Retry buy
                </button>
                <button
                  className="btn-primary text-xs px-2 py-1.5 w-full"
                  onClick={() => action(r.id, "complete")}
                  disabled={busy === r.id}
                >
                  Mark complete
                </button>
                <button
                  className="btn-danger text-xs px-2 py-1.5 w-full"
                  onClick={() => action(r.id, "fail")}
                  disabled={busy === r.id}
                >
                  Refund
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
