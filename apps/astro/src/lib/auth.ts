import type { AstroSession } from 'astro';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { users } from '../db/schema';

export type User = typeof users.$inferSelect;

/** セッションに入っているユーザーIDから、ログイン中のユーザーを引く。 */
export async function getCurrentUser(session: AstroSession | undefined): Promise<User | null> {
  const userId = await session?.get('userId');
  if (userId === undefined) return null;
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  return user ?? null;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user ?? null;
}
