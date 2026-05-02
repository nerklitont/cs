"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { toast } from "sonner";
import { LogIn } from "lucide-react";

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/";
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await signIn("credentials", {
      login,
      password,
      callbackUrl,
      redirect: false,
    });
    setBusy(false);
    if (!res || res.error) {
      toast.error("Invalid credentials");
      return;
    }
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card p-7">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 chip border-gold-500/30 bg-gold-500/10 text-gold-200 mb-3">
            <LogIn size={12} /> Welcome back
          </div>
          <h1 className="font-display text-2xl">Sign in to Driftcase</h1>
        </div>

        <a
          href={`/api/auth/steam`}
          className="btn w-full bg-[#171a21] hover:bg-[#1f242e] text-white border border-bg-line"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://community.cloudflare.steamstatic.com/public/shared/images/responsive/header_logo.png"
            alt=""
            className="h-5"
          />
          Sign in with Steam
        </a>

        <div className="my-5 flex items-center gap-3 text-xs text-zinc-500">
          <div className="flex-1 h-px bg-bg-line" /> or with credentials <div className="flex-1 h-px bg-bg-line" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Username or email</label>
            <input
              className="input"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Password</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="text-center mt-5 text-sm text-zinc-400">
          New here?{" "}
          <Link href="/register" className="text-gold-300 hover:text-gold-200">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}
