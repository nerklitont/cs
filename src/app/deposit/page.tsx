import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { DepositForm } from "@/components/site/deposit-form";

export const dynamic = "force-dynamic";

export default async function DepositPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/deposit");
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) redirect("/login");

  const recentDeposits = await prisma.deposit.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-display text-3xl mb-1">Deposit</h1>
      <p className="text-zinc-400 text-sm mb-8">
        Add balance to start opening cases. Real payment providers will be wired later — for now this works in test mode.
      </p>

      <DepositForm
        currency={user.currency}
        balanceCents={user.balanceCents}
        recent={recentDeposits.map((d) => ({
          id: d.id,
          amount: d.amountCents,
          currency: d.currency,
          method: d.method,
          status: d.status,
          createdAt: d.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
