import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  tradeUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) =>
        v === "" ||
        /^https:\/\/steamcommunity\.com\/tradeoffer\/new\/\?partner=\d+&token=[A-Za-z0-9_-]+$/.test(
          v,
        ),
      "Invalid trade URL",
    ),
  currency: z.enum(["USD", "RUB"]),
  clientSeed: z.string().min(4).max(64),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }
  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      tradeUrl: parsed.data.tradeUrl || null,
      currency: parsed.data.currency,
      clientSeed: parsed.data.clientSeed,
    },
  });
  return NextResponse.json({ ok: true });
}
