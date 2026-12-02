import { and, asc, count, desc, eq, inArray, like, ne, or, sql } from 'drizzle-orm';
import { db } from '../db';
import { articleTags, articles, favorites, tags, users } from '../db/schema';
import { slugify } from './slug';
import type { ArticleInput } from './validation';

export const PAGE_SIZE = 10;
const POPULAR_TAGS_LIMIT = 10;

export type Article = Awaited<ReturnType<typeof withTagsAndFavorites>>[number];

const articleColumns = {
  id: articles.id,
  slug: articles.slug,
  title: articles.title,
  description: articles.description,
  body: articles.body,
  createdAt: articles.createdAt,
  authorId: articles.authorId,
  authorName: users.username,
  authorImage: users.image,
};

function selectArticles() {
  return db.select(articleColumns).from(articles).innerJoin(users, eq(users.id, articles.authorId));
}

/** 記事の行に、タグ(名前順)とお気に入りの数・状態を付ける。 */
async function withTagsAndFavorites(
  rows: Awaited<ReturnType<typeof selectArticles>>,
  viewerId: number | undefined,
) {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const [tagRows, favoriteRows] = await Promise.all([
    db
      .select({ articleId: articleTags.articleId, name: tags.name })
      .from(articleTags)
      .innerJoin(tags, eq(tags.id, articleTags.tagId))
      .where(inArray(articleTags.articleId, ids))
      .orderBy(asc(tags.name)),
    db
      .select({
        articleId: favorites.articleId,
        count: count(),
        favorited: sql<boolean>`coalesce(bool_or(${favorites.userId} = ${viewerId ?? null}), false)`,
      })
      .from(favorites)
      .where(inArray(favorites.articleId, ids))
      .groupBy(favorites.articleId),
  ]);

  return rows.map((row) => {
    const favorite = favoriteRows.find((f) => f.articleId === row.id);
    return {
      ...row,
      tags: tagRows.filter((t) => t.articleId === row.id).map((t) => t.name),
      favoritesCount: favorite?.count ?? 0,
      favorited: favorite?.favorited ?? false,
    };
  });
}

export async function listArticles({ tag, page, viewerId }: { tag?: string; page: number; viewerId?: number }) {
  const filter = tag
    ? inArray(
        articles.id,
        db
          .select({ id: articleTags.articleId })
          .from(articleTags)
          .innerJoin(tags, eq(tags.id, articleTags.tagId))
          .where(eq(tags.name, tag)),
      )
    : undefined;

  const [rows, total] = await Promise.all([
    selectArticles()
      .where(filter)
      .orderBy(desc(articles.createdAt), desc(articles.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.$count(articles, filter),
  ]);

  return {
    articles: await withTagsAndFavorites(rows, viewerId),
    totalPages: Math.ceil(total / PAGE_SIZE),
  };
}

export async function findArticle(slug: string, viewerId?: number): Promise<Article | null> {
  const rows = await selectArticles().where(eq(articles.slug, slug));
  const [article] = await withTagsAndFavorites(rows, viewerId);
  return article ?? null;
}

export async function popularTags(): Promise<string[]> {
  const rows = await db
    .select({ name: tags.name })
    .from(tags)
    .innerJoin(articleTags, eq(articleTags.tagId, tags.id))
    .groupBy(tags.id)
    .orderBy(desc(count()), asc(tags.name))
    .limit(POPULAR_TAGS_LIMIT);
  return rows.map((row) => row.name);
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function uniqueSlug(tx: Transaction, title: string, ownId?: number) {
  const base = slugify(title);
  // slug は文字・数字・ハイフンだけなので、LIKE のエスケープは要らない。
  const rows = await tx
    .select({ slug: articles.slug })
    .from(articles)
    .where(
      and(
        or(eq(articles.slug, base), like(articles.slug, `${base}-%`)),
        ownId === undefined ? undefined : ne(articles.id, ownId),
      ),
    );
  const taken = new Set(rows.map((row) => row.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

async function replaceTags(tx: Transaction, articleId: number, names: string[]) {
  await tx.delete(articleTags).where(eq(articleTags.articleId, articleId));
  if (names.length === 0) return;
  await tx
    .insert(tags)
    .values(names.map((name) => ({ name })))
    .onConflictDoNothing();
  const rows = await tx.select({ id: tags.id }).from(tags).where(inArray(tags.name, names));
  await tx.insert(articleTags).values(rows.map((row) => ({ articleId, tagId: row.id })));
}

export async function createArticle(authorId: number, input: ArticleInput): Promise<string> {
  return db.transaction(async (tx) => {
    const slug = await uniqueSlug(tx, input.title);
    const [{ id }] = await tx
      .insert(articles)
      .values({ slug, title: input.title, description: input.description, body: input.body, authorId })
      .returning({ id: articles.id });
    await replaceTags(tx, id, input.tags);
    return slug;
  });
}

export async function updateArticle(
  article: { id: number; slug: string; title: string },
  input: ArticleInput,
): Promise<string> {
  return db.transaction(async (tx) => {
    const slug = input.title === article.title ? article.slug : await uniqueSlug(tx, input.title, article.id);
    await tx
      .update(articles)
      .set({ slug, title: input.title, description: input.description, body: input.body, updatedAt: new Date() })
      .where(eq(articles.id, article.id));
    await replaceTags(tx, article.id, input.tags);
    return slug;
  });
}

export async function deleteArticle(id: number) {
  await db.delete(articles).where(eq(articles.id, id));
}

export async function setFavorite(userId: number, articleId: number, favorited: boolean) {
  if (favorited) {
    await db.insert(favorites).values({ userId, articleId }).onConflictDoNothing();
  } else {
    await db.delete(favorites).where(and(eq(favorites.userId, userId), eq(favorites.articleId, articleId)));
  }
  return { favorited, count: await db.$count(favorites, eq(favorites.articleId, articleId)) };
}
