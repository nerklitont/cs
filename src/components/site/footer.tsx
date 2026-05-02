import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-bg-line">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 text-sm">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-gold-300 to-gold-600 grid place-items-center font-display text-black text-xs">
              DC
            </div>
            <span className="font-display tracking-wide">
              DRIFT<span className="text-gold-400">CASE</span>
            </span>
          </div>
          <p className="mt-3 text-zinc-400 leading-relaxed">
            Open premium CS2 cases, upgrade skins and withdraw straight to your Steam inventory via market.csgo.com.
          </p>
        </div>
        <div>
          <div className="text-zinc-200 font-medium mb-3">Play</div>
          <ul className="space-y-2 text-zinc-400">
            <li><Link href="/cases" className="hover:text-white">Cases</Link></li>
            <li><Link href="/upgrade" className="hover:text-white">Upgrade</Link></li>
            <li><Link href="/inventory" className="hover:text-white">Inventory</Link></li>
            <li><Link href="/deposit" className="hover:text-white">Deposit</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-zinc-200 font-medium mb-3">Trust</div>
          <ul className="space-y-2 text-zinc-400">
            <li><Link href="/provably-fair" className="hover:text-white">Provably Fair</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
            <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/responsible" className="hover:text-white">Responsible Gaming</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-zinc-200 font-medium mb-3">18+</div>
          <p className="text-zinc-400 leading-relaxed">
            Driftcase is intended for adults only. Play responsibly. Gambling can be addictive — set your limits and only spend what you can afford to lose.
          </p>
        </div>
      </div>
      <div className="border-t border-bg-line">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 text-xs text-zinc-500 flex items-center justify-between">
          <span>© {new Date().getFullYear()} Driftcase. All rights reserved.</span>
          <span>Powered by market.csgo.com</span>
        </div>
      </div>
    </footer>
  );
}
