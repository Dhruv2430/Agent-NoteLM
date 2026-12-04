import { eq } from "drizzle-orm";
import { db, users, type User } from "@/db";
import type { CloudHikeUser } from "@/lib/auth/cloudhike";

/**
 * Persists a newly registered or authenticated CloudHike user into the local
 * PostgreSQL `users` table, keeping profile metadata synchronized.
 */
export async function syncUserToDatabase(
  authUser: CloudHikeUser
): Promise<User> {
  const normalizedEmail = authUser.email.trim().toLowerCase();
  const displayName =
    authUser.name?.trim() || normalizedEmail.split("@")[0] || "User";
  const now = new Date();

  const [savedUser] = await db
    .insert(users)
    .values({
      id: authUser.id,
      name: displayName,
      email: normalizedEmail,
      image: authUser.image ?? null,
      emailVerified: Boolean(authUser.emailVerified),
      createdAt: authUser.createdAt ? new Date(authUser.createdAt) : now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: users.id,
      set: {
        name: displayName,
        email: normalizedEmail,
        image: authUser.image ?? null,
        emailVerified: Boolean(authUser.emailVerified),
        updatedAt: now,
      },
    })
    .returning();

  return savedUser;
}

export async function findLocalUserById(userId: string): Promise<User | null> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return user ?? null;
}
