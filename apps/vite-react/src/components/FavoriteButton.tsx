import type { ArticleSummary } from '../api.ts'
import { useFavorite } from './useFavorite.ts'

const buttonClass = (favorited: boolean) =>
  `btn btn-sm ${favorited ? 'btn-primary' : 'btn-outline-primary'}`

/** 一覧用の、ハートと件数だけのボタン。 */
export function FavoriteCountButton({ article }: { article: ArticleSummary }) {
  const { toggle, isPending } = useFavorite(article)
  return (
    <button
      type="button"
      className={`${buttonClass(article.favorited)} pull-xs-right`}
      onClick={toggle}
      disabled={isPending}
    >
      ♥ {article.favoritesCount}
    </button>
  )
}

/** 記事詳細用の、ラベル付きのボタン。 */
export function FavoriteArticleButton({ article }: { article: ArticleSummary }) {
  const { toggle, isPending } = useFavorite(article)
  return (
    <button type="button" className={buttonClass(article.favorited)} onClick={toggle} disabled={isPending}>
      ♥ {article.favorited ? 'Unfavorite' : 'Favorite'} Article{' '}
      <span className="counter">({article.favoritesCount})</span>
    </button>
  )
}
