import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { useToken } from '../auth.ts'
import { ArticlePreview } from '../components/ArticlePreview.tsx'
import { Pagination } from '../components/Pagination.tsx'
import { PAGE_SIZE, articlesQuery, tagsQuery } from '../queries.ts'

export function HomePage() {
  const [searchParams] = useSearchParams()
  const tag = searchParams.get('tag')
  const page = Math.max(1, Math.trunc(Number(searchParams.get('page'))) || 1)

  const articles = useQuery(articlesQuery(useToken(), tag, page))
  const tags = useQuery(tagsQuery)

  return (
    <div className="home-page">
      <div className="banner">
        <div className="container">
          <h1 className="logo-font">conduit</h1>
          <p>A place to share your knowledge.</p>
        </div>
      </div>

      <div className="container page">
        <div className="row">
          <div className="col-md-9">
            <div className="feed-toggle">
              <ul className="nav nav-pills outline-active">
                <li className="nav-item">
                  <Link className={tag ? 'nav-link' : 'nav-link active'} to="/">
                    Global Feed
                  </Link>
                </li>
                {tag && (
                  <li className="nav-item">
                    <Link className="nav-link active" to={{ search: `?${new URLSearchParams({ tag })}` }}>
                      # {tag}
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            {articles.isPending ? (
              <div className="article-preview">Loading articles...</div>
            ) : articles.isError ? (
              <div className="article-preview">Failed to load articles.</div>
            ) : (
              <>
                {articles.data.articles.length === 0 ? (
                  <div className="article-preview">No articles are here... yet.</div>
                ) : (
                  articles.data.articles.map((article) => (
                    <ArticlePreview key={article.slug} article={article} />
                  ))
                )}
                <Pagination
                  page={page}
                  pageCount={Math.ceil(articles.data.articlesCount / PAGE_SIZE)}
                  tag={tag}
                />
              </>
            )}
          </div>

          <div className="col-md-3">
            <div className="sidebar">
              <p>Popular Tags</p>
              <div className="tag-list">
                {tags.data?.tags.map((name) => (
                  <Link
                    key={name}
                    className="tag-pill tag-default"
                    to={{ search: `?${new URLSearchParams({ tag: name })}` }}
                  >
                    {name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
