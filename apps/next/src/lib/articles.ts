import "server-only";
import { and, asc, count, desc, eq, exists, inArray, sql, type SQL } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import { articles, articleTags, favorites, tags, users } from "@/lib/db/schema";

export const PAGE_SIZE = 10;

export type ArticlePreview = {
  id: number;
  slug: string;
  title: string;
  description: string;
  createdAt: Date;
  authorId: number;
  author: { username: string; image: string | null };
  tags: string[];
  favoritesCount: number;
  favorited: boolean;
};

export type Article = ArticlePreview & { body: string };

function selectArticles(viewerId: number | null) {
  return db
    .select({
      id: articles.id,
      slug: articles.slug,
      title: articles.title,
      description: articles.description,
      body: articles.body,
      createdAt: articles.createdAt,
      authorId: articles.authorId,
      author: { username: users.username, image: users.image },
      favoritesCount: db.$count(favorites, eq(favorites.articleId, articles.id)),
      favorited:
        viewerId === null
          ? sql<boolean>`false`
          : sql<boolean>`${exists(
              db
                .select({ one: sql`1` })
                .from(favorites)
                .where(and(eq(favorites.articleId, articles.id), eq(favorites.userId, viewerId))),
            )}`,
    })
    .from(articles)
    .innerJoin(users, eq(users.id, articles.authorId))
    .$dynamic();
}

async function withTags<T extends { id: number }>(rows: T[]): Promise<(T & { tags: string[] })[]> {
  if (rows.length === 0) return [];
  const tagRows = await db
    .select({ articleId: articleTags.articleId, name: tags.name })
    .from(articleTags)
    .innerJoin(tags, eq(tags.id, articleTags.tagId))
    .where(
      inArray(
        articleTags.articleId,
        rows.map((row) => row.id),
      ),
    )
    .orderBy(asc(tags.name));
  return rows.map((row) => ({
    ...row,
    tags: tagRows.filter((t) => t.articleId === row.id).map((t) => t.name),
  }));
}

function hasTag(tag: string): SQL {
  return exists(
    db
      .select({ one: sql`1` })
      .from(articleTags)
      .innerJoin(tags, eq(tags.id, articleTags.tagId))
      .where(and(eq(articleTags.articleId, articles.id), eq(tags.name, tag))),
  );
}

export async function listArticles({ tag, page, viewerId }: { tag?: string; page: number; viewerId: number | null }) {
  const where = tag ? hasTag(tag) : undefined;
  const [rows, total] = await Promise.all([
    selectArticles(viewerId)
      .where(where)
      .orderBy(desc(articles.createdAt), desc(articles.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.$count(articles, where),
  ]);
  return { articles: await withTags(rows), pageCount: Math.ceil(total / PAGE_SIZE) };
}

export const getArticle = cache(async (slug: string, viewerId: number | null): Promise<Article | null> => {
  const rows = await selectArticles(viewerId).where(eq(articles.slug, slug)).limit(1);
  const [article] = await withTags(rows);
  return article ?? null;
});

export async function popularTags(): Promise<string[]> {
  const rows = await db
    .select({ name: tags.name })
    .from(tags)
    .innerJoin(articleTags, eq(articleTags.tagId, tags.id))
    .groupBy(tags.id)
    .orderBy(desc(count()), asc(tags.name))
    .limit(10);
  return rows.map((row) => row.name);
}
