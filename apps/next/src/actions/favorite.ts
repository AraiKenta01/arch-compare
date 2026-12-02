"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { articles, favorites } from "@/lib/db/schema";

export async function setFavorite(articleId: number, favorited: boolean) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!Number.isSafeInteger(articleId)) return;

  if (favorited) {
    const [article] = await db.select({ id: articles.id }).from(articles).where(eq(articles.id, articleId)).limit(1);
    if (article) await db.insert(favorites).values({ userId: user.id, articleId }).onConflictDoNothing();
  } else {
    await db.delete(favorites).where(and(eq(favorites.userId, user.id), eq(favorites.articleId, articleId)));
  }
  refresh();
}
