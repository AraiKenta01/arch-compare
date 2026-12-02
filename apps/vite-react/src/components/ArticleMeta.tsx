import type { ReactNode } from 'react'
import type { ArticleSummary } from '../api.ts'
import { formatDate } from '../format.ts'

export function ArticleMeta({ article, children }: { article: ArticleSummary; children?: ReactNode }) {
  const { author } = article
  return (
    <div className="article-meta">
      {author.image && (
        <a>
          <img src={author.image} />
        </a>
      )}
      <div className="info">
        <a className="author">{author.username}</a>
        <span className="date">{formatDate(article.createdAt)}</span>
      </div>
      {children}
    </div>
  )
}
