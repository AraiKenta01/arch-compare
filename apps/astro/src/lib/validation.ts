export interface ArticleFields {
  title: string;
  description: string;
  body: string;
  tags: string;
}

export interface ArticleInput {
  title: string;
  description: string;
  body: string;
  tags: string[];
}

// PostgreSQL の VARCHAR(n) と同じく、コードポイント数で数える。
const length = (value: string) => [...value].length;

export function validateArticle(fields: ArticleFields): { input: ArticleInput; errors: string[] } {
  const input: ArticleInput = {
    title: fields.title.trim(),
    description: fields.description.trim(),
    body: fields.body.replaceAll('\r\n', '\n'),
    tags: [...new Set(fields.tags.split(',').map((tag) => tag.trim()).filter(Boolean))],
  };

  const errors: string[] = [];
  for (const key of ['title', 'description', 'body'] as const) {
    if (!input[key].trim()) errors.push(`${key} can't be blank`);
  }
  if (length(input.title) > 100) errors.push('title is too long (maximum is 100 characters)');
  if (length(input.description) > 255) errors.push('description is too long (maximum is 255 characters)');
  if (input.tags.some((tag) => length(tag) > 50)) errors.push('tag is too long (maximum is 50 characters)');

  return { input, errors };
}
