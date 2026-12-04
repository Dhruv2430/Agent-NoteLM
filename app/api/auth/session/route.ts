import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCloudHikeSession } from "@/lib/auth/cloudhike";
import {
  getServerSession,
  OAUTH_NEXT_COOKIE_NAME,
  setSessionCookie,
} from "@/lib/auth/session";
import { syncUserToDatabase } from "@/lib/auth/sync-user";
import { sanitizeRedirectPath } from "@/lib/auth/validation";

export async function GET() {
  const auth = await getServerSession();
  if (!auth) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({ user: auth.user }, { status: 200 });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (!token) {
    return NextResponse.json(
      { error: "Missing authentication token." },
      { status: 400 }
    );
  }

  const sessionPayload = await getCloudHikeSession(token);
  if (!sessionPayload) {
    return NextResponse.json(
      { error: "Invalid or expired authentication token." },
      { status: 401 }
    );
  }

  const savedUser = await syncUserToDatabase(sessionPayload.user);
  await setSessionCookie(token, sessionPayload.session.expiresAt);

  const cookieStore = await cookies();
  const nextCookie = cookieStore.get(OAUTH_NEXT_COOKIE_NAME)?.value;
  cookieStore.delete(OAUTH_NEXT_COOKIE_NAME);

  const redirectTo = sanitizeRedirectPath(nextCookie, "/");

  return NextResponse.json(
    { user: savedUser, redirectTo },
    { status: 200 }
  );
}
