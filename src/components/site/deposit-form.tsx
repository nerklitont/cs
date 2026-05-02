"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { CreditCard, Wallet, Coins, Boxes, Check, ArrowRight } from "lucide-react";
import { formatPrice, cn } from "@/lib/utils";

const QUICK_USD = [5, 10, 25, 50, 100, 250];
const QUICK_RUB = [500, 1000, 2500, 5000, 10000, 25000];

type RecentDeposit = {
  id: string;
  amount: number;
  currency: "USD" | "RUB";
  method: string;
  status: string;
  createdAt: string;
};

type Method = "CARD" | "CRYPTO" | "SKINS";

const METHODS: { id: Method; label: string; sub: string; icon: React.ElementType }[] = [
  { id: "CARD", label: "Card", sub: "Visa / Mastercard / Mir", icon: CreditCard },
  { id: "CRYPTO", label: "Crypto", sub: "BTC, ETH, USDT", icon: Coins },
  { id: "SKINS", label: "Skins", sub: "Deposit CS2 skins from Steam", icon: Boxes },
];

const CRYPTO_OPTIONS = ["BTC", "ETH", "USDT (TRC-20)", "USDT (ERC-20)", "TON", "LTC"] as const;

export function DepositForm({
  currency,
  balanceCents,
  recent,
}: {
  currency: "USD" | "RUB";
  balanceCents: number;
  recent: RecentDeposit[];
}) {
  const router = useRouter();
  const { update } = useSession();
  const [method, setMethod] = useState<Method>("CARD");
  const [amount, setAmount] = useState<number>(currency === "USD" ? 25 : 1000);
  const [crypto, setCrypto] = useState<typeof CRYPTO_OPTIONS[number]>("USDT (TRC-20)");
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvc: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const quick = currency === "USD" ? QUICK_USD : QUICK_RUB;
  const min = currency === "USD" ? 1 : 100;
  const max = currency === "USD" ? 10000 : 1_000_000;

  const fee = useMemo(() => {
    if (method === "CARD") return 0.025;
    if (method === "CRYPTO") return 0.0;
    return 0.0; // skins valued at market price
  }, [method]);

  const totalCredit = Math.max(0, Math.round(amount * 100 * (1 + fee)));

  async function submit() {
    if (amount < min || amount > max) {
      toast.error(`Amount must be between ${min} and ${max}`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method,
          amountCents: amount * 100,
          currency,
          meta:
            method === "CRYPTO"
              ? { crypto }
              : method === "CARD"
              ? { last4: card.number.slice(-4) }
              : {},
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Deposit failed");
        return;
      }
      toast.success("Test deposit credited");
      setDone(true);
      await update();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6">
      <div className="space-y-6">
        <div className="card p-5">
          <div className="text-xs uppercase tracking-wider text-zinc-500 mb-1">Current balance</div>
          <div className="font-display text-3xl text-gold-300">
            {formatPrice(balanceCents, currency)}
          </div>
        </div>

        <div className="card p-5">
          <div className="font-display text-lg mb-4">Choose method</div>
          <div className="grid sm:grid-cols-3 gap-3">
            {METHODS.map((m) => {
              const Icon = m.icon;
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={cn(
                    "rounded-xl border p-4 text-left transition-all",
                    active
                      ? "border-gold-400/60 bg-gold-500/5 shadow-neon-gold"
                      : "border-bg-line bg-bg-surface2 hover:border-bg-line/80",
                  )}
                >
                  <div className="flex items-center gap-2.5 mb-2">
                    <div
                      className={cn(
                        "w-9 h-9 rounded-lg grid place-items-center",
                        active ? "bg-gold-500/20 text-gold-300" : "bg-bg-card text-zinc-400",
                      )}
                    >
                      <Icon size={18} />
                    </div>
                    <div className="font-medium text-white">{m.label}</div>
                  </div>
                  <div className="text-xs text-zinc-500">{m.sub}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card p-5">
          <div className="font-display text-lg mb-4">Amount</div>
          <div className="flex items-center gap-3 mb-3">
            <div className="relative flex-1">
              <input
                type="number"
                min={min}
                max={max}
                step={currency === "USD" ? 1 : 100}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="input pr-12 text-2xl font-display"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">
                {currency}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {quick.map((q) => (
              <button
                key={q}
                onClick={() => setAmount(q)}
                className={cn(
                  "btn px-3 py-1.5 text-xs",
                  amount === q ? "bg-gold-500/20 text-gold-200 border border-gold-500/40" : "btn-secondary",
                )}
              >
                {currency === "USD" ? `$${q}` : `${q.toLocaleString()} ₽`}
              </button>
            ))}
          </div>
        </div>

        {method === "CARD" && (
          <div className="card p-5 space-y-4">
            <div className="font-display text-lg">Card details</div>
            <div>
              <label className="label">Card number</label>
              <input
                className="input tracking-widest"
                placeholder="4111 1111 1111 1111"
                value={card.number}
                onChange={(e) => setCard({ ...card, number: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Cardholder name</label>
              <input
                className="input"
                placeholder="JOHN DOE"
                value={card.name}
                onChange={(e) => setCard({ ...card, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Expiry</label>
                <input
                  className="input"
                  placeholder="MM / YY"
                  value={card.expiry}
                  onChange={(e) => setCard({ ...card, expiry: e.target.value })}
                />
              </div>
              <div>
                <label className="label">CVC</label>
                <input
                  className="input"
                  placeholder="123"
                  value={card.cvc}
                  onChange={(e) => setCard({ ...card, cvc: e.target.value })}
                />
              </div>
            </div>
            <p className="text-xs text-zinc-500">
              No real card processor is connected — entries are not transmitted. Wire up
              FreeKassa / ЮKassa / Stripe in production.
            </p>
          </div>
        )}

        {method === "CRYPTO" && (
          <div className="card p-5 space-y-4">
            <div className="font-display text-lg">Crypto network</div>
            <div className="grid sm:grid-cols-3 gap-2">
              {CRYPTO_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setCrypto(opt)}
                  className={cn(
                    "rounded-lg border px-3 py-2.5 text-sm",
                    crypto === opt
                      ? "border-gold-400/60 bg-gold-500/10 text-gold-200"
                      : "border-bg-line bg-bg-surface2 text-zinc-300 hover:border-bg-line/80",
                  )}
                >
                  {opt}
                </button>
              ))}
            </div>
            <div className="rounded-xl bg-bg-surface2 border border-bg-line p-4">
              <div className="text-xs text-zinc-500 mb-1">Deposit address (test)</div>
              <div className="font-mono text-xs text-zinc-200 break-all">
                {crypto.startsWith("BTC")
                  ? "bc1qfakeexamplebtcdepositaddress0000000000000"
                  : crypto.startsWith("ETH")
                  ? "0xfAkeExampleEthDepositAddress0000000000000000"
                  : "TFakeExampleTronUsdtDepositAddress0000000"}
              </div>
            </div>
            <p className="text-xs text-zinc-500">
              Wire NowPayments / Cryptomus / Coinbase Commerce in production.
            </p>
          </div>
        )}

        {method === "SKINS" && (
          <div className="card p-5">
            <div className="font-display text-lg mb-3">Deposit skins from Steam</div>
            <ol className="text-sm text-zinc-300 space-y-2 list-decimal list-inside">
              <li>Click <span className="text-gold-300 font-medium">Initiate deposit</span> below to receive a one-time bot trade.</li>
              <li>Send the skins through the trade offer (no items will be removed without your confirmation).</li>
              <li>Your balance is credited at live market.csgo.com prices once the trade settles.</li>
            </ol>
            <p className="text-xs text-zinc-500 mt-4">
              In production: market.csgo.com sells the deposited items and credits proceeds.
            </p>
          </div>
        )}

        <div className="card p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-zinc-300">
            You will receive{" "}
            <span className="text-gold-300 font-display text-base">
              {formatPrice(totalCredit, currency)}
            </span>{" "}
            balance.
            {method === "CARD" && (
              <span className="text-xs text-zinc-500 block mt-0.5">Includes a {Math.round(fee * 100)}% bonus on card test deposits.</span>
            )}
          </div>
          <button onClick={submit} disabled={busy || done} className="btn-primary text-base px-5 py-3">
            {done ? <Check size={16} /> : <Wallet size={16} />}
            {done ? "Credited" : busy ? "Processing…" : "Deposit"}
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <aside className="card p-5">
        <div className="font-display text-lg mb-3">History</div>
        {recent.length === 0 ? (
          <div className="text-sm text-zinc-500">No deposits yet.</div>
        ) : (
          <div className="divide-y divide-bg-line">
            {recent.map((d) => (
              <div key={d.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <div className="text-zinc-200 capitalize">{d.method.toLowerCase()}</div>
                  <div className="text-xs text-zinc-500">{new Date(d.createdAt).toLocaleString()}</div>
                </div>
                <div className="text-right">
                  <div className="text-gold-300">{formatPrice(d.amount, d.currency)}</div>
                  <div
                    className={cn(
                      "text-[10px] uppercase tracking-wider",
                      d.status === "COMPLETED" ? "text-emerald-400" : "text-zinc-500",
                    )}
                  >
                    {d.status}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}
