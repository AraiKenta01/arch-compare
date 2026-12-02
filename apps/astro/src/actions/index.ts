import { ActionError, defineAction, type ActionAPIContext } from 'astro:actions';
import { z } from 'astro/zod';
import { createArticle, deleteArticle, findArticle, setFavorite, updateArticle } from '../lib/articles';
import { findUserByEmail, getCurrentUser } from '../lib/auth';
import { validateArticle } from '../lib/validation';

// フォーム送信では空欄が null になる。
const formText = z
  .string()
  .nullable()
  .transform((value) => value ?? '');

async function requireUser(context: ActionAPIContext) {
  const user = await getCurrentUser(context.session);
  if (!user) throw new ActionError({ code: 'UNAUTHORIZED' });
  return user;
}

async function requireArticle(slug: string) {
  const article = await findArticle(slug);
  if (!article) throw new ActionError({ code: 'NOT_FOUND' });
  return article;
}

async function requireOwnArticle(slug: string, userId: number) {
  const article = await requireArticle(slug);
  if (article.authorId !== userId) throw new ActionError({ code: 'FORBIDDEN' });
  return article;
}

export const server = {
  // パスワードは検証しない(spec/README.md)ので、受け取らない。
  login: defineAction({
    accept: 'form',
    input: z.object({ email: formText }),
    handler: async ({ email }, context) => {
      const user = await findUserByEmail(email.trim());
      if (!user) return { ok: false as const, email, errors: ['email or password is invalid'] };
      await context.session?.regenerate();
      context.session?.set('userId', user.id);
      return { ok: true as const };
    },
  }),

  logout: defineAction({
    accept: 'form',
    handler: async (_, context) => {
      context.session?.destroy();
    },
  }),

  // 入力エラーは例外にせず値と一緒に返す。再表示するフォームに入力値を残すため。
  saveArticle: defineAction({
    accept: 'form',
    input: z.object({
      slug: z.string().optional(),
      title: formText,
      description: formText,
      body: formText,
      tags: formText,
    }),
    handler: async ({ slug, ...fields }, context) => {
      const user = await requireUser(context);
      const article = slug ? await requireOwnArticle(slug, user.id) : null;
      const { input, errors } = validateArticle(fields);
      if (errors.length > 0) return { ok: false as const, fields, errors };
      const savedSlug = article ? await updateArticle(article, input) : await createArticle(user.id, input);
      return { ok: true as const, slug: savedSlug };
    },
  }),

  deleteArticle: defineAction({
    accept: 'form',
    input: z.object({ slug: z.string() }),
    handler: async ({ slug }, context) => {
      const user = await requireUser(context);
      const article = await requireOwnArticle(slug, user.id);
      await deleteArticle(article.id);
    },
  }),

  // お気に入りボタン(React の島)から JSON で呼ぶ。
  setFavorite: defineAction({
    input: z.object({ slug: z.string(), favorited: z.boolean() }),
    handler: async ({ slug, favorited }, context) => {
      const user = await requireUser(context);
      const article = await requireArticle(slug);
      return setFavorite(user.id, article.id, favorited);
    },
  }),
};
