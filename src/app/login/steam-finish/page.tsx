"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";

function Inner() {
  const router = useRouter();
  const params = useSearchParams();
  const ticket = params.get("ticket");

  useEffect(() => {
    if (!ticket) {
      toast.error("Steam sign-in failed");
      router.replace("/login");
      return;
    }
    (async () => {
      const res = await signIn("steam", {
        steamSession: ticket,
        redirect: false,
      });
      if (res?.error) {
        toast.error("Steam sign-in failed");
        router.replace("/login");
      } else {
        router.replace("/");
        router.refresh();
      }
    })();
  }, [ticket, router]);

  return (
    <div className="min-h-[40vh] grid place-items-center">
      <div className="card p-8 text-center">
        <div className="font-display text-lg">Finishing Steam sign-in…</div>
        <div className="text-zinc-400 text-sm mt-2">One moment.</div>
      </div>
    </div>
  );
}

export default function SteamFinish() {
  return (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  );
}
