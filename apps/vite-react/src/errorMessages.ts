import { ApiError } from './api.ts'

// API のキー名と、画面に出す項目名が違うもの。
const FIELD_NAMES: Record<string, string> = { tagList: 'tag' }

export function toMessages(error: Error | null): string[] {
  if (!error) return []
  if (error instanceof ApiError) {
    const messages = Object.entries(error.errors).flatMap(([field, details]) =>
      details.map((detail) => `${FIELD_NAMES[field] ?? field} ${detail}`),
    )
    if (messages.length > 0) return messages
  }
  return [error.message]
}
