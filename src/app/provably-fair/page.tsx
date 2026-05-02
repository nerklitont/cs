import { ShieldCheck } from "lucide-react";
import { ProvablyFairVerifier } from "@/components/site/pf-verifier";

export const metadata = {
  title: "Provably Fair · Driftcase",
};

export default function ProvablyFairPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/15 grid place-items-center text-emerald-300">
          <ShieldCheck size={20} />
        </div>
        <div>
          <h1 className="font-display text-3xl">Provably Fair</h1>
          <p className="text-zinc-400 text-sm">Every roll is cryptographically verifiable.</p>
        </div>
      </div>

      <div className="card p-6 prose prose-invert prose-sm max-w-none">
        <p>
          Driftcase uses an industry-standard provably fair protocol to guarantee
          that case openings and upgrades cannot be manipulated by us after the fact.
        </p>
        <h3>The protocol</h3>
        <ol>
          <li>
            Before each roll, we generate a fresh <code>server_seed</code> (32 random bytes)
            and publish its SHA-256 <code>server_seed_hash</code> to you immediately.
          </li>
          <li>
            We combine the <code>server_seed</code> with your <code>client_seed</code> (which you control
            from your profile) and a per-user <code>nonce</code> that is incremented every roll.
          </li>
          <li>
            The result is computed as <code>HMAC-SHA256(server_seed, client_seed:nonce)</code>.
            We take the first 8 hex characters as a 32-bit number, then take it modulo 10,000,000 to
            get the final roll value <code>0..9,999,999</code>.
          </li>
          <li>
            For a case, the roll is mapped onto the cumulative weight space of the case items.
            For an upgrade, the roll is compared to the success threshold = round(chance × 10,000,000).
          </li>
          <li>
            After the roll, we reveal the <code>server_seed</code>. You can hash it yourself and verify it
            matches the previously published <code>server_seed_hash</code>, then re-run the HMAC to confirm.
          </li>
        </ol>
        <h3>Verifier</h3>
        <p>Use the form below to recompute any roll yourself and check that it matches.</p>
      </div>

      <div className="mt-6">
        <ProvablyFairVerifier />
      </div>
    </div>
  );
}
