import { NextResponse } from "next/server";

/**
 * Initiates Steam OpenID 2.0 sign-in. We redirect the user to Steam.
 * The realm/return_to must be HTTPS for production.
 */
export async function GET() {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const realm = baseUrl;
  const returnTo = `${baseUrl}/api/auth/steam/callback`;
  const params = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": returnTo,
    "openid.realm": realm,
    "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
  });
  const target = `https://steamcommunity.com/openid/login?${params.toString()}`;
  return NextResponse.redirect(target);
}
