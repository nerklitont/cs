"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { Box, Sparkles, User, LogOut, Wallet, ShieldCheck, Briefcase, KeyRound } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

const NAV = [
  { href: "/cases", label: "Cases", icon: Box },
  { href: "/upgrade", label: "Upgrade", icon: Sparkles },
  { href: "/inventory", label: "Inventory", icon: Briefcase },
  { href: "/provably-fair", label: "Provably Fair", icon: ShieldCheck },
];

export function Header() {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-bg/70 border-b border-bg-line">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="relative w-9 h-9">
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-gold-300 to-gold-600 shadow-neon-gold group-hover:shadow-[0_0_36px_rgba(234,166,33,0.5)] transition-shadow" />
            <div className="absolute inset-[2px] rounded-[10px] bg-bg flex items-center justify-center">
              <span className="font-display text-gold-300 text-sm">DC</span>
            </div>
          </div>
          <span className="font-display text-lg tracking-wide hidden sm:block">
            DRIFT<span className="text-gold-400">CASE</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors",
                  active
                    ? "bg-bg-surface2 text-white"
                    : "text-zinc-400 hover:text-white hover:bg-bg-surface2/60",
                )}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex-1" />

        {status === "authenticated" && session?.user ? (
          <div className="flex items-center gap-3">
            <Link
              href="/deposit"
              className="hidden sm:flex items-center gap-2 chip border-gold-500/30 bg-gold-500/10 text-gold-200 hover:bg-gold-500/20 transition px-3 py-2"
            >
              <Wallet size={14} />
              <span className="font-medium">
                {formatPrice(session.user.balanceCents, session.user.currency)}
              </span>
              <span className="text-gold-300/80">+</span>
            </Link>

            <DropdownMenu.Root>
              <DropdownMenu.Trigger className="flex items-center gap-2 rounded-full bg-bg-surface2 hover:bg-bg-card border border-bg-line px-2 py-1 transition">
                {session.user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={session.user.image}
                    alt=""
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-glow to-cyan-glow grid place-items-center">
                    <User size={14} className="text-black" />
                  </div>
                )}
                <span className="hidden sm:block text-sm text-zinc-200 max-w-[120px] truncate">
                  {session.user.name}
                </span>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  className="z-50 min-w-[200px] rounded-xl border border-bg-line bg-bg-surface shadow-card-glow p-1 animate-fade-in"
                >
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/profile"
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-200 hover:bg-bg-surface2 outline-none cursor-pointer"
                    >
                      <User size={14} /> Profile
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/inventory"
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-200 hover:bg-bg-surface2 outline-none cursor-pointer"
                    >
                      <Briefcase size={14} /> Inventory
                    </Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/deposit"
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-200 hover:bg-bg-surface2 outline-none cursor-pointer"
                    >
                      <Wallet size={14} /> Deposit
                    </Link>
                  </DropdownMenu.Item>
                  {session.user.role === "ADMIN" && (
                    <DropdownMenu.Item asChild>
                      <Link
                        href="/admin"
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gold-200 hover:bg-bg-surface2 outline-none cursor-pointer"
                      >
                        <KeyRound size={14} /> Admin
                      </Link>
                    </DropdownMenu.Item>
                  )}
                  <DropdownMenu.Separator className="h-px bg-bg-line my-1" />
                  <DropdownMenu.Item
                    onSelect={() => signOut({ callbackUrl: "/" })}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-zinc-300 hover:bg-bg-surface2 outline-none cursor-pointer"
                  >
                    <LogOut size={14} /> Logout
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost">
              Login
            </Link>
            <Link href="/register" className="btn-primary">
              Sign up
            </Link>
          </div>
        )}
      </div>

      {/* Mobile nav */}
      <div className="md:hidden border-t border-bg-line">
        <div className="mx-auto max-w-7xl px-2 py-2 grid grid-cols-4 gap-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center py-1.5 rounded-lg text-[11px] gap-0.5",
                  active ? "bg-bg-surface2 text-white" : "text-zinc-400",
                )}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
}
