import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  getCloudHikeSession,
  type CloudHikeSession,
} from "@/lib/auth/cloudhike";
import { findLocalUserById, syncUserToDatabase } from "@/lib/auth/sync-user";
import type { User } from "@/db";

export const SESSION_COOKIE_NAME = "notelm_session";
export const OAUTH_NEXT_COOKIE_NAME = "notelm_oauth_next";

const DEFAULT_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export async function setSessionCookie(
  token: string,
  expiresAt?: string | Date
) {
  const cookieStore = await cookies();
  const expires = expiresAt
    ? new Date(expiresAt)
    : new Date(Date.now() + DEFAULT_SESSION_MAX_AGE_SECONDS * 1000);

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export interface AuthenticatedSession {
  token: string;
  session: CloudHikeSession;
  user: User;
}

/**
 * Validates the HTTP-only session cookie against CloudHike Auth and ensures
 * the corresponding user record is available in PostgreSQL.
 */
export const getServerSession = cache(
  async (): Promise<AuthenticatedSession | null> => {
    const token = await getSessionToken();
    if (!token) return null;

    const payload = await getCloudHikeSession(token);
    if (!payload) return null;

    let dbUser = await findLocalUserById(payload.user.id);
    if (!dbUser) {
      dbUser = await syncUserToDatabase(payload.user);
    }

    return {
      token,
      session: payload.session,
      user: dbUser,
    };
  }
);

export async function getCurrentUser(): Promise<User | null> {
  const auth = await getServerSession();
  return auth?.user ?? null;
}

export async function requireUser(redirectTo = "/sign-in"): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(redirectTo);
  }
  return user;
}
