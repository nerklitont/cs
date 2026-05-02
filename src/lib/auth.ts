import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { generateClientSeed } from "./provably-fair";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Credentials",
      credentials: {
        login: { label: "Login", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.login || !credentials?.password) return null;
        const login = credentials.login.trim();
        const user = await prisma.user.findFirst({
          where: {
            OR: [{ email: login.toLowerCase() }, { username: login }],
          },
        });
        if (!user || !user.passwordHash) return null;
        if (user.banned) return null;
        const ok = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!ok) return null;
        return {
          id: user.id,
          name: user.username ?? user.email ?? user.steamId ?? user.id,
          email: user.email ?? undefined,
          image: user.avatarUrl ?? undefined,
        };
      },
    }),
    // We integrate Steam OpenID via a custom CredentialsProvider that
    // accepts a one-time `steamSession` token issued by /api/auth/steam/callback.
    CredentialsProvider({
      id: "steam",
      name: "Steam",
      credentials: {
        steamSession: { label: "steamSession", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.steamSession) return null;
        const session = await prisma.appSetting.findUnique({
          where: { key: `steam_session:${credentials.steamSession}` },
        });
        if (!session) return null;
        const data = JSON.parse(session.value) as {
          steamId: string;
          username?: string;
          avatar?: string;
          createdAt: number;
        };
        // Single-use, valid for 5 minutes.
        if (Date.now() - data.createdAt > 5 * 60_000) {
          await prisma.appSetting.delete({ where: { key: session.key } }).catch(() => {});
          return null;
        }
        await prisma.appSetting.delete({ where: { key: session.key } }).catch(() => {});

        const existing = await prisma.user.findUnique({ where: { steamId: data.steamId } });
        if (existing) {
          if (existing.banned) return null;
          // Refresh avatar/profile.
          await prisma.user.update({
            where: { id: existing.id },
            data: {
              avatarUrl: data.avatar ?? existing.avatarUrl,
              username: existing.username ?? data.username ?? null,
            },
          });
          return {
            id: existing.id,
            name: existing.username ?? data.username ?? existing.steamId ?? existing.id,
            image: existing.avatarUrl ?? data.avatar ?? undefined,
          };
        }

        const created = await prisma.user.create({
          data: {
            steamId: data.steamId,
            username: data.username ?? null,
            avatarUrl: data.avatar ?? null,
            clientSeed: generateClientSeed(),
          },
        });
        return {
          id: created.id,
          name: created.username ?? data.username ?? data.steamId,
          image: created.avatarUrl ?? data.avatar ?? undefined,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token?.uid && session.user) {
        const u = await prisma.user.findUnique({ where: { id: token.uid as string } });
        if (u) {
          session.user.id = u.id;
          session.user.name = u.username ?? u.email ?? u.steamId ?? u.id;
          session.user.image = u.avatarUrl ?? null;
          session.user.role = u.role;
          session.user.currency = u.currency;
          session.user.balanceCents = u.balanceCents;
          session.user.steamId = u.steamId ?? null;
          session.user.tradeUrl = u.tradeUrl ?? null;
        }
      }
      return session;
    },
  },
};
