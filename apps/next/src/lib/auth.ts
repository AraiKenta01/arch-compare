import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { readSessionUserId } from "@/lib/session";

export const getCurrentUser = cache(async () => {
  const userId = await readSessionUserId();
  if (userId === null) return null;
  const [user] = await db
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return user ?? null;
});
