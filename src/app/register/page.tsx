"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "user_exists") toast.error("User with this email or username already exists");
        else toast.error("Registration failed");
        return;
      }
      const login = await signIn("credentials", {
        login: username,
        password,
        redirect: false,
      });
      if (login?.error) {
        toast.error("Auto-login failed; please sign in manually");
        router.push("/login");
        return;
      }
      router.push("/");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card p-7">
        <h1 className="font-display text-2xl text-center mb-6">Create your account</h1>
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
          Sign up with Steam
        </a>
        <div className="my-5 flex items-center gap-3 text-xs text-zinc-500">
          <div className="flex-1 h-px bg-bg-line" /> or <div className="flex-1 h-px bg-bg-line" />
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Username</label>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={3}
              required
            />
          </div>
          <div>
            <label className="label">Email</label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
              minLength={6}
              required
            />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? "Creating…" : "Create account"}
          </button>
        </form>
        <div className="text-center mt-5 text-sm text-zinc-400">
          Already have an account?{" "}
          <Link href="/login" className="text-gold-300 hover:text-gold-200">
            Sign in
          </Link>
        </div>
        <p className="text-xs text-zinc-500 text-center mt-4">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="hover:text-zinc-300">
            Terms
          </Link>{" "}
          and confirm you are 18+.
        </p>
      </div>
    </div>
  );
}
