import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { ShieldCheck, Boxes, Send, Users, KeyRound, Settings, BarChart3 } from "lucide-react";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/admin");
  const u = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!u || u.role !== "ADMIN") redirect("/");

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 grid lg:grid-cols-[220px_1fr] gap-6 items-start">
      <aside className="card p-3 sticky top-20">
        <div className="flex items-center gap-2 px-3 py-2 text-gold-300">
          <ShieldCheck size={16} />
          <span className="font-display tracking-wide text-sm">Admin</span>
        </div>
        <nav className="mt-2 space-y-0.5 text-sm">
          <NavLink href="/admin" icon={<BarChart3 size={14} />}>Overview</NavLink>
          <NavLink href="/admin/cases" icon={<Boxes size={14} />}>Cases</NavLink>
          <NavLink href="/admin/withdrawals" icon={<Send size={14} />}>Withdrawals</NavLink>
          <NavLink href="/admin/users" icon={<Users size={14} />}>Users</NavLink>
          <NavLink href="/admin/settings" icon={<Settings size={14} />}>Settings</NavLink>
          <NavLink href="/admin/api-keys" icon={<KeyRound size={14} />}>API keys</NavLink>
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function NavLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-300 hover:bg-bg-surface2 hover:text-white"
    >
      {icon}
      {children}
    </Link>
  );
}
