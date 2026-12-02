import { clearToken, getToken } from './auth.ts'

// 開発時は Vite の proxy、本番ビルドは ① spring を直接呼ぶ。
const API_URL =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? '/api' : 'http://localhost:8080/api')

export interface User {
  email: string
  token: string
  username: string
  bio: string | null
  image: string | null
}

export interface ArticleSummary {
  slug: string
  title: string
  description: string
  tagList: string[]
  createdAt: string
  updatedAt: string
  favorited: boolean
  favoritesCount: number
  author: {
    username: string
    bio: string | null
    image: string | null
  }
}

export interface Article extends ArticleSummary {
  body: string
}

export interface ArticleList {
  articles: ArticleSummary[]
  articlesCount: number
}

export interface ArticleInput {
  title: string
  description: string
  body: string
  tagList: string[]
}

type ErrorBody = Record<string, string[]>

export class ApiError extends Error {
  readonly status: number
  readonly errors: ErrorBody

  constructor(status: number, errors: ErrorBody) {
    super(`API request failed with status ${status}`)
    this.status = status
    this.errors = errors
  }
}

async function request<T>(
  path: string,
  { method = 'GET', body, signal }: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const token = getToken()
  const headers = new Headers()
  if (token) headers.set('Authorization', `Token ${token}`)
  if (body !== undefined) headers.set('Content-Type', 'application/json')

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  if (!response.ok) {
    // 期限切れなどで使えなくなったトークンは捨てて、未ログインに戻す。
    if (response.status === 401 && token) clearToken()
    const data: { errors?: ErrorBody } | null = await response.json().catch(() => null)
    throw new ApiError(response.status, data?.errors ?? {})
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

const articlePath = (slug: string) => `/articles/${encodeURIComponent(slug)}`

export const api = {
  login: (email: string, password: string) =>
    request<{ user: User }>('/users/login', { method: 'POST', body: { user: { email, password } } }),

  currentUser: (signal?: AbortSignal) => request<{ user: User }>('/user', { signal }),

  articles: (params: { tag: string | null; limit: number; offset: number }, signal?: AbortSignal) => {
    const query = new URLSearchParams({ limit: String(params.limit), offset: String(params.offset) })
    if (params.tag) query.set('tag', params.tag)
    return request<ArticleList>(`/articles?${query}`, { signal })
  },

  article: (slug: string, signal?: AbortSignal) =>
    request<{ article: Article }>(articlePath(slug), { signal }),

  createArticle: (article: ArticleInput) =>
    request<{ article: Article }>('/articles', { method: 'POST', body: { article } }),

  updateArticle: (slug: string, article: ArticleInput) =>
    request<{ article: Article }>(articlePath(slug), { method: 'PUT', body: { article } }),

  deleteArticle: (slug: string) => request<void>(articlePath(slug), { method: 'DELETE' }),

  setFavorite: (slug: string, favorite: boolean) =>
    request<{ article: Article }>(`${articlePath(slug)}/favorite`, {
      method: favorite ? 'POST' : 'DELETE',
    }),

  tags: (signal?: AbortSignal) => request<{ tags: string[] }>('/tags', { signal }),
}
