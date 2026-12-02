import { keepPreviousData, queryOptions, skipToken, useQuery } from '@tanstack/react-query'
import { api } from './api.ts'
import { useToken } from './auth.ts'

export const PAGE_SIZE = 10

// favorited はログインユーザーで変わるので、記事のキーにはトークンを含める。
export const articlesQuery = (token: string | null, tag: string | null, page: number) =>
  queryOptions({
    queryKey: ['articles', { token, tag, page }],
    queryFn: ({ signal }) =>
      api.articles({ tag, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }, signal),
    placeholderData: keepPreviousData,
  })

export const articleQuery = (token: string | null, slug: string) =>
  queryOptions({
    queryKey: ['article', slug, { token }],
    queryFn: ({ signal }) => api.article(slug, signal),
  })

export const userQuery = (token: string | null) =>
  queryOptions({
    queryKey: ['user', { token }],
    queryFn: token ? ({ signal }) => api.currentUser(signal) : skipToken,
    staleTime: Infinity,
  })

export const tagsQuery = queryOptions({
  queryKey: ['tags'],
  queryFn: ({ signal }) => api.tags(signal),
})

export function useCurrentUser() {
  const token = useToken()
  const { data } = useQuery(userQuery(token))
  return token ? data?.user : undefined
}
