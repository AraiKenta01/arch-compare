import { sanitizeText } from "@/lib/params";

export type ArticleInput = {
  title: string;
  description: string;
  body: string;
  tagList: string;
};

const TITLE_MAX = 100;
const DESCRIPTION_MAX = 255;
const TAG_MAX = 50;

// VARCHAR(n) と同じくコードポイント単位で数える
const length = (value: string) => [...value].length;

export function readArticleInput(formData: FormData): ArticleInput {
  const read = (name: string) => sanitizeText(String(formData.get(name) ?? ""));
  return {
    title: read("title"),
    description: read("description"),
    body: read("body").replaceAll("\r\n", "\n"),
    tagList: read("tagList"),
  };
}

export function parseTags(tagList: string): string[] {
  return [...new Set(tagList.split(",").map((tag) => tag.trim()).filter(Boolean))];
}

export function validateArticle(input: ArticleInput): string[] {
  const errors: string[] = [];
  const title = input.title.trim();
  const description = input.description.trim();

  if (!title) errors.push("title can't be blank");
  else if (length(title) > TITLE_MAX) errors.push(`title is too long (maximum is ${TITLE_MAX} characters)`);
  if (!description) errors.push("description can't be blank");
  else if (length(description) > DESCRIPTION_MAX)
    errors.push(`description is too long (maximum is ${DESCRIPTION_MAX} characters)`);
  if (!input.body.trim()) errors.push("body can't be blank");
  if (parseTags(input.tagList).some((tag) => length(tag) > TAG_MAX))
    errors.push(`tag is too long (maximum is ${TAG_MAX} characters)`);

  return errors;
}
