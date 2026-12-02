import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type SubmitEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { ApiError, api, type Article } from '../api.ts'
import { useToken } from '../auth.ts'
import { ErrorMessages } from '../components/ErrorMessages.tsx'
import { toMessages } from '../errorMessages.ts'
import { articleQuery, useCurrentUser } from '../queries.ts'
import { NotFoundPage } from './NotFoundPage.tsx'

export function EditorPage() {
  const { slug } = useParams()
  const token = useToken()

  // 画面を開くときの確認は router の middleware。ここは開いた後にトークンが無効になった場合。
  if (!token) return <Navigate to="/login" replace />
  if (!slug) return <EditorForm key="new" />
  return <EditArticle key={slug} slug={slug} />
}

function EditArticle({ slug }: { slug: string }) {
  const user = useCurrentUser()
  const { data, error } = useQuery(articleQuery(useToken(), slug))

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (!data || !user) return null
  if (data.article.author.username !== user.username) return <Navigate to="/" replace />
  return <EditorForm article={data.article} />
}

const parseTags = (value: string) => [
  ...new Set(
    value
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
  ),
]

function EditorForm({ article }: { article?: Article }) {
  const token = useToken()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [title, setTitle] = useState(article?.title ?? '')
  const [description, setDescription] = useState(article?.description ?? '')
  const [body, setBody] = useState(article?.body ?? '')
  const [tags, setTags] = useState(article?.tagList.join(', ') ?? '')

  const save = useMutation({
    mutationFn: () => {
      const input = { title, description, body, tagList: parseTags(tags) }
      return article ? api.updateArticle(article.slug, input) : api.createArticle(input)
    },
    onSuccess: async (data) => {
      const { slug } = data.article
      queryClient.setQueryData(articleQuery(token, slug).queryKey, data)
      queryClient.removeQueries({ queryKey: ['articles'] })
      await queryClient.invalidateQueries({ queryKey: ['tags'] })
      await navigate(`/article/${encodeURIComponent(slug)}`)
      // タイトルを変えると slug も変わるので、古いキャッシュは消す。
      if (article && article.slug !== slug) {
        queryClient.removeQueries({ queryKey: ['article', article.slug] })
      }
    },
  })

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    save.mutate()
  }

  return (
    <div className="editor-page">
      <div className="container page">
        <div className="row">
          <div className="col-md-10 offset-md-1 col-xs-12">
            <ErrorMessages messages={toMessages(save.error)} />

            <form onSubmit={submit}>
              <fieldset>
                <fieldset className="form-group">
                  <input
                    type="text"
                    className="form-control form-control-lg"
                    placeholder="Article Title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                </fieldset>
                <fieldset className="form-group">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="What's this article about?"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </fieldset>
                <fieldset className="form-group">
                  <textarea
                    className="form-control"
                    rows={8}
                    placeholder="Write your article (in markdown)"
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                  />
                </fieldset>
                <fieldset className="form-group">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter tags"
                    value={tags}
                    onChange={(event) => setTags(event.target.value)}
                  />
                </fieldset>
                <button
                  type="submit"
                  className="btn btn-lg pull-xs-right btn-primary"
                  disabled={save.isPending || save.isSuccess}
                >
                  Publish Article
                </button>
              </fieldset>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
