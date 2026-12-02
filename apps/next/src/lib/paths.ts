export function articlePath(slug: string): string {
  return `/article/${encodeURIComponent(slug)}`;
}

export function editorPath(slug: string): string {
  return `/editor/${encodeURIComponent(slug)}`;
}

export function homePath(tag?: string, page = 1): string {
  const query = new URLSearchParams();
  if (tag) query.set("tag", tag);
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `/?${query}` : "/";
}
