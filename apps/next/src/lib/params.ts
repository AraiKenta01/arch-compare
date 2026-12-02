// PostgreSQL は文字列中の NUL を受け付けず 500 になるので置き換える
export function sanitizeText(value: string): string {
  return value.replaceAll("\0", "\uFFFD");
}

// 動的セグメントはパーセントエンコードされたまま渡ってくるので戻す
export function decodeSlug(slug: string): string {
  try {
    return sanitizeText(decodeURIComponent(slug));
  } catch {
    return slug;
  }
}
