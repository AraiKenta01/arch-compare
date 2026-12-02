import { Link } from 'react-router'
import type { ArticleSummary } from '../api.ts'
import { ArticleMeta } from './ArticleMeta.tsx'
import { FavoriteCountButton } from './FavoriteButton.tsx'
import { TagList } from './TagList.tsx'

export function ArticlePreview({ article }: { article: ArticleSummary }) {
  return (
    <div className="article-preview">
      <ArticleMeta article={article}>
        <FavoriteCountButton article={article} />
      </ArticleMeta>
      <Link to={`/article/${encodeURIComponent(article.slug)}`} className="preview-link">
        <h1>{article.title}</h1>
        <p>{article.description}</p>
        <span>Read more...</span>
        <TagList tags={article.tagList} />
      </Link>
    </div>
  )
}
