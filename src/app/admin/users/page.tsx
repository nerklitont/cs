import { prisma } from "@/lib/db";
import { AdminUsers } from "@/components/admin/users-client";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl">Users</h1>
      <AdminUsers
        users={users.map((u) => ({
          id: u.id,
          name: u.username ?? u.email ?? u.steamId ?? "—",
          email: u.email,
          steamId: u.steamId,
          balance: u.balanceCents,
          currency: u.currency,
          role: u.role,
          banned: u.banned,
          createdAt: u.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
