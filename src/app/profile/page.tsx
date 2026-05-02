import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { ProfileForm } from "@/components/site/profile-form";
import { formatPrice } from "@/lib/utils";
import { ShieldCheck, User as UserIcon } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/profile");
  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) redirect("/login");

  const txs = await prisma.transaction.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 grid lg:grid-cols-[260px_1fr] gap-8 items-start">
      <aside className="card p-5">
        <div className="flex items-center gap-3 mb-4">
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatarUrl}
              alt=""
              className="w-12 h-12 rounded-full object-cover border border-bg-line"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-glow to-cyan-glow grid place-items-center">
              <UserIcon size={20} className="text-black" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-white font-medium truncate">{user.username ?? user.email ?? user.steamId}</div>
            <div className="text-xs text-zinc-500 truncate">
              {user.steamId ? `Steam ID ${user.steamId}` : user.email}
            </div>
          </div>
        </div>
        <div className="rounded-xl bg-bg-surface2 p-3 mb-4">
          <div className="text-xs text-zinc-500 uppercase tracking-wider">Balance</div>
          <div className="text-xl font-display text-gold-300">
            {formatPrice(user.balanceCents, user.currency)}
          </div>
          <Link href="/deposit" className="btn-primary text-xs mt-3 w-full">
            Deposit
          </Link>
        </div>
        <Link
          href="/provably-fair"
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white"
        >
          <ShieldCheck size={14} /> Provably Fair
        </Link>
      </aside>

      <div className="space-y-6">
        <ProfileForm
          tradeUrl={user.tradeUrl ?? ""}
          currency={user.currency}
          clientSeed={user.clientSeed}
        />

        <div className="card p-5">
          <div className="font-display text-lg mb-3">Recent activity</div>
          {txs.length === 0 ? (
            <div className="text-sm text-zinc-500 text-center py-6">No activity yet.</div>
          ) : (
            <div className="divide-y divide-bg-line">
              {txs.map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <div className="text-zinc-200">{t.description ?? t.type}</div>
                    <div className="text-xs text-zinc-500">
                      {new Date(t.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div
                    className={
                      t.amountCents >= 0 ? "text-emerald-400" : "text-zinc-300"
                    }
                  >
                    {t.amountCents >= 0 ? "+" : ""}
                    {formatPrice(t.amountCents, t.currency)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
