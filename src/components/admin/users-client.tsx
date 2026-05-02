"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { formatPrice } from "@/lib/utils";

type U = {
  id: string;
  name: string;
  email: string | null;
  steamId: string | null;
  balance: number;
  currency: "USD" | "RUB";
  role: "USER" | "ADMIN";
  banned: boolean;
  createdAt: string;
};

export function AdminUsers({ users }: { users: U[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [adjustOpen, setAdjustOpen] = useState<string | null>(null);
  const [adjustAmount, setAdjustAmount] = useState("");

  async function adjust(id: string) {
    const cents = Math.round(Number(adjustAmount) * 100);
    if (!Number.isFinite(cents) || cents === 0) {
      toast.error("Enter a non-zero amount");
      return;
    }
    setBusy(id);
    try {
      const res = await fetch(`/api/admin/users/${id}/adjust`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents: cents }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed");
        return;
      }
      toast.success(`Balance adjusted by ${formatPrice(cents)}`);
      setAdjustOpen(null);
      setAdjustAmount("");
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function toggleBan(id: string) {
    setBusy(id);
    try {
      const res = await fetch(`/api/admin/users/${id}/toggle-ban`, { method: "POST" });
      if (!res.ok) {
        toast.error("Failed");
        return;
      }
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-bg-surface2 text-zinc-400">
          <tr>
            <th className="text-left px-4 py-2">User</th>
            <th className="text-right px-4 py-2">Balance</th>
            <th className="text-left px-4 py-2">Role</th>
            <th className="text-left px-4 py-2">Joined</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-t border-bg-line align-top">
              <td className="px-4 py-3">
                <div className="text-white">{u.name}</div>
                <div className="text-[10px] text-zinc-500">
                  {u.email ?? "—"}
                  {u.steamId && <> · steam {u.steamId}</>}
                </div>
              </td>
              <td className="px-4 py-3 text-right text-gold-300">
                {formatPrice(u.balance, u.currency)}
              </td>
              <td className="px-4 py-3">
                <span className={u.role === "ADMIN" ? "text-gold-300" : "text-zinc-300"}>{u.role}</span>
                {u.banned && <span className="ml-2 text-red-400">BANNED</span>}
              </td>
              <td className="px-4 py-3 text-zinc-500">{new Date(u.createdAt).toLocaleDateString()}</td>
              <td className="px-4 py-3 text-right">
                {adjustOpen === u.id ? (
                  <div className="flex items-center gap-1">
                    <input
                      className="input text-xs h-8 py-1 w-24"
                      placeholder="USD"
                      value={adjustAmount}
                      onChange={(e) => setAdjustAmount(e.target.value)}
                    />
                    <button
                      className="btn-primary text-xs px-2 py-1"
                      onClick={() => adjust(u.id)}
                      disabled={busy === u.id}
                    >
                      OK
                    </button>
                    <button
                      className="btn-secondary text-xs px-2 py-1"
                      onClick={() => setAdjustOpen(null)}
                    >
                      ×
                    </button>
                  </div>
                ) : (
                  <div className="flex justify-end gap-1">
                    <button
                      className="btn-secondary text-xs px-2 py-1"
                      onClick={() => {
                        setAdjustOpen(u.id);
                        setAdjustAmount("");
                      }}
                    >
                      ± balance
                    </button>
                    <button
                      className={u.banned ? "btn-secondary text-xs px-2 py-1" : "btn-danger text-xs px-2 py-1"}
                      onClick={() => toggleBan(u.id)}
                      disabled={busy === u.id}
                    >
                      {u.banned ? "Unban" : "Ban"}
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
