import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Markdown from 'react-markdown'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, api, type Article } from '../api.ts'
import { useToken } from '../auth.ts'
import { ArticleMeta } from '../components/ArticleMeta.tsx'
import { ErrorMessages } from '../components/ErrorMessages.tsx'
import { FavoriteLabelButton } from '../components/FavoriteButton.tsx'
import { TagList } from '../components/TagList.tsx'
import { toMessages } from '../errorMessages.ts'
import { articleQuery, useCurrentUser } from '../queries.ts'
import { NotFoundPage } from './NotFoundPage.tsx'

export function ArticlePage() {
  const slug = useParams().slug!
  const { data, error } = useQuery(articleQuery(useToken(), slug))

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (!data) {
    return (
      <div className="article-page">
        <div className="container page">{error ? 'Failed to load the article.' : 'Loading article...'}</div>
      </div>
    )
  }
  return <ArticleView key={data.article.slug} article={data.article} />
}

function ArticleView({ article }: { article: Article }) {
  const token = useToken()
  const user = useCurrentUser()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isAuthor = user?.username === article.author.username
  // ログイン中でユーザーが未取得の間は、著者かどうか決まらないのでボタンを出さない。
  const isViewerKnown = !token || user !== undefined

  const remove = useMutation({
    mutationFn: () => api.deleteArticle(article.slug),
    onSuccess: async () => {
      // 消した記事が一覧に一瞬残らないように、一覧のキャッシュは捨てる。
      queryClient.removeQueries({ queryKey: ['articles'] })
      await queryClient.invalidateQueries({ queryKey: ['tags'] })
      await navigate('/')
      queryClient.removeQueries({ queryKey: ['article', article.slug] })
    },
  })

  const meta = (target: 'Post' | 'Article') => (
    <ArticleMeta article={article}>
      {isAuthor ? (
        <>
          <Link className="btn btn-sm btn-outline-secondary" to={`/editor/${encodeURIComponent(article.slug)}`}>
            Edit Article
          </Link>{' '}
          <button
            type="button"
            className="btn btn-sm btn-outline-danger"
            onClick={() => remove.mutate()}
            disabled={remove.isPending || remove.isSuccess}
          >
            Delete Article
          </button>
        </>
      ) : (
        isViewerKnown && <FavoriteLabelButton article={article} target={target} />
      )}
    </ArticleMeta>
  )

  return (
    <div className="article-page">
      <div className="banner">
        <div className="container">
          <h1>{article.title}</h1>
          {meta('Post')}
        </div>
      </div>

      <div className="container page">
        <ErrorMessages messages={toMessages(remove.error)} />
        <div className="row article-content">
          <div className="col-md-12">
            {/* react-markdown は本文中の生の HTML を要素にせず、文字として出す。 */}
            <Markdown>{article.body}</Markdown>
            <TagList tags={article.tagList} />
          </div>
        </div>

        <hr />

        <div className="article-actions">{meta('Article')}</div>
      </div>
    </div>
  )
}
