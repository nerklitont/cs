import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { Boxes, Send, Users, Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const [users, cases, opens, withdrawalsAll, withdrawalsCompleted, deposits] = await Promise.all([
    prisma.user.count(),
    prisma.case.count(),
    prisma.roll.count({ where: { type: "CASE" } }),
    prisma.withdrawal.count(),
    prisma.withdrawal.count({ where: { status: "COMPLETED" } }),
    prisma.transaction.aggregate({
      where: { type: "DEPOSIT" },
      _sum: { amountCents: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl">Overview</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={<Users size={16} />} label="Players" value={users.toLocaleString()} />
        <Stat icon={<Boxes size={16} />} label="Cases / opens" value={`${cases} / ${opens.toLocaleString()}`} />
        <Stat icon={<Send size={16} />} label="Withdrawals" value={`${withdrawalsCompleted} / ${withdrawalsAll}`} />
        <Stat icon={<Wallet size={16} />} label="Deposit volume" value={formatPrice(deposits._sum.amountCents ?? 0)} />
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-zinc-500 text-xs uppercase tracking-wider">
        {icon}
        {label}
      </div>
      <div className="mt-2 font-display text-2xl text-white">{value}</div>
    </div>
  );
}
