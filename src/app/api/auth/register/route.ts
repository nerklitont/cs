import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { generateClientSeed } from "@/lib/provably-fair";

const schema = z.object({
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_-]+$/),
  email: z.string().email(),
  password: z.string().min(6).max(128),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", issues: parsed.error.issues }, { status: 400 });
  }
  const { username, email, password } = parsed.data;
  const exists = await prisma.user.findFirst({
    where: { OR: [{ username }, { email: email.toLowerCase() }] },
  });
  if (exists) {
    return NextResponse.json({ error: "user_exists" }, { status: 409 });
  }
  const hash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      username,
      email: email.toLowerCase(),
      passwordHash: hash,
      clientSeed: generateClientSeed(),
    },
  });
  return NextResponse.json({ ok: true, id: user.id });
}
