"use server";

import { and, eq, inArray, like, ne, or } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { parseTags, readArticleInput, validateArticle, type ArticleInput } from "@/lib/article-input";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { articles, articleTags, tags } from "@/lib/db/schema";
import { articlePath } from "@/lib/paths";
import { slugify } from "@/lib/slug";

export type EditorState = { values: ArticleInput; errors: string[] };

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function uniqueSlug(tx: Transaction, title: string, exceptId?: number): Promise<string> {
  const base = slugify(title);
  // base は文字・数字・ハイフンだけなので LIKE のエスケープは不要
  const rows = await tx
    .select({ slug: articles.slug })
    .from(articles)
    .where(
      and(
        or(eq(articles.slug, base), like(articles.slug, `${base}-%`)),
        exceptId === undefined ? undefined : ne(articles.id, exceptId),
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

async function findOwnArticle(articleId: number, userId: number) {
  const [article] = await db
    .select({ id: articles.id, slug: articles.slug, title: articles.title, authorId: articles.authorId })
    .from(articles)
    .where(eq(articles.id, articleId))
    .limit(1);
  if (!article) notFound();
  if (article.authorId !== userId) redirect("/");
  return article;
}

/** articleId が null なら新規投稿、それ以外は編集 */
export async function saveArticle(
  articleId: number | null,
  _prev: EditorState,
  formData: FormData,
): Promise<EditorState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const current = articleId === null ? null : await findOwnArticle(articleId, user.id);

  const values = readArticleInput(formData);
  const errors = validateArticle(values);
  if (errors.length > 0) return { values, errors };

  const title = values.title.trim();
  const fields = { title, description: values.description.trim(), body: values.body };

  const slug = await db.transaction(async (tx) => {
    let saved: { id: number; slug: string };
    if (current === null) {
      [saved] = await tx
        .insert(articles)
        .values({ ...fields, slug: await uniqueSlug(tx, title), authorId: user.id })
        .returning({ id: articles.id, slug: articles.slug });
    } else {
      const slug = title === current.title ? current.slug : await uniqueSlug(tx, title, current.id);
      [saved] = await tx
        .update(articles)
        .set({ ...fields, slug, updatedAt: new Date() })
        .where(eq(articles.id, current.id))
        .returning({ id: articles.id, slug: articles.slug });
    }
    await replaceTags(tx, saved.id, parseTags(values.tagList));
    return saved.slug;
  });

  redirect(articlePath(slug));
}

export async function deleteArticle(articleId: number) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const article = await findOwnArticle(articleId, user.id);

  await db.delete(articles).where(eq(articles.id, article.id));
  redirect("/");
}
