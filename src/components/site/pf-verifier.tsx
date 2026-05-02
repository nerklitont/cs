"use client";

import { useState } from "react";

async function sha256Hex(s: string): Promise<string> {
  const buf = new TextEncoder().encode(s);
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacSha256Hex(key: string, msg: string): Promise<string> {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function ProvablyFairVerifier() {
  const [serverSeed, setServerSeed] = useState("");
  const [clientSeed, setClientSeed] = useState("");
  const [nonce, setNonce] = useState("");
  const [hash, setHash] = useState("");
  const [roll, setRoll] = useState("");
  const [match, setMatch] = useState<null | boolean>(null);

  async function verify() {
    if (!serverSeed) return;
    const computedHash = await sha256Hex(serverSeed);
    setHash(computedHash);
    if (!clientSeed || nonce === "") {
      setRoll("");
      setMatch(null);
      return;
    }
    const hmac = await hmacSha256Hex(serverSeed, `${clientSeed}:${nonce}`);
    const intVal = parseInt(hmac.slice(0, 8), 16);
    const rollValue = intVal % 10_000_000;
    setRoll(String(rollValue));
    setMatch(true);
  }

  return (
    <div className="card p-5 space-y-3">
      <div className="font-display text-lg">Verifier</div>
      <div>
        <label className="label">Server seed</label>
        <input
          className="input font-mono text-xs"
          value={serverSeed}
          onChange={(e) => setServerSeed(e.target.value)}
          placeholder="paste server_seed from your roll"
        />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="label">Client seed</label>
          <input
            className="input font-mono text-xs"
            value={clientSeed}
            onChange={(e) => setClientSeed(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Nonce</label>
          <input
            type="number"
            className="input font-mono text-xs"
            value={nonce}
            onChange={(e) => setNonce(e.target.value)}
          />
        </div>
      </div>
      <button onClick={verify} className="btn-primary">
        Verify
      </button>
      {hash && (
        <div className="text-xs text-zinc-300 font-mono break-all">
          <div>SHA-256(server_seed) = {hash}</div>
          {roll && <div className="mt-1">roll value = {roll}</div>}
          {match === true && <div className="mt-1 text-emerald-400">Recomputed successfully.</div>}
        </div>
      )}
    </div>
  );
}
