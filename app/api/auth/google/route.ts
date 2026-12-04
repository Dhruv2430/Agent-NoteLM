import { NextRequest, NextResponse } from "next/server";
import { buildGoogleOAuthUrl } from "@/lib/auth/cloudhike";
import { OAUTH_NEXT_COOKIE_NAME } from "@/lib/auth/session";
import { sanitizeRedirectPath } from "@/lib/auth/validation";

export async function GET(request: NextRequest) {
  const nextPath = sanitizeRedirectPath(
    request.nextUrl.searchParams.get("next"),
    "/"
  );

  const origin =
    request.nextUrl.origin ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";
  const callbackUrl = `${origin.replace(/\/+$/, "")}/auth/callback`;

  try {
    const googleUrl = buildGoogleOAuthUrl(callbackUrl);
    const response = NextResponse.redirect(googleUrl);

    response.cookies.set(OAUTH_NEXT_COOKIE_NAME, nextPath, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 10,
    });

    return response;
  } catch (error) {
    console.error("Google OAuth initiation failed:", error);
    return NextResponse.redirect(
      new URL("/sign-in?error=oauth_unavailable", origin)
    );
  }
}
