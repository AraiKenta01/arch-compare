import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { ApiError, api, type ArticleList, type ArticleSummary } from '../api.ts'
import { useToken } from '../auth.ts'
import { articleQuery } from '../queries.ts'

export function useFavorite(article: ArticleSummary) {
  const token = useToken()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: () => api.setFavorite(article.slug, !article.favorited),
    onSuccess: async ({ article: updated }) => {
      // 取得中の古いレスポンスに上書きされないように止めてから、返ってきた記事をキャッシュに書く。
      await queryClient.cancelQueries({ queryKey: ['articles'] })
      await queryClient.cancelQueries({ queryKey: ['article', updated.slug] })
      queryClient.setQueriesData<ArticleList>(
        { queryKey: ['articles'] },
        (list) =>
          list && {
            ...list,
            articles: list.articles.map((item) => (item.slug === updated.slug ? updated : item)),
          },
      )
      queryClient.setQueryData(articleQuery(token, updated.slug).queryKey, { article: updated })
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) void navigate('/login')
    },
  })

  return {
    isPending: mutation.isPending,
    toggle: () => {
      if (token) mutation.mutate()
      else void navigate('/login')
    },
  }
}
