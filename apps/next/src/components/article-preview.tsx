import Link from "next/link";
import { AuthorInfo } from "@/components/author-info";
import { FavoriteButton } from "@/components/favorite-button";
import { TagList } from "@/components/tag-list";
import type { ArticlePreview as Preview } from "@/lib/articles";
import { articlePath } from "@/lib/paths";

export function ArticlePreview({ article }: { article: Preview }) {
  return (
    <div className="article-preview">
      <div className="article-meta">
        <AuthorInfo article={article} />
        <FavoriteButton
          variant="list"
          articleId={article.id}
          favorited={article.favorited}
          count={article.favoritesCount}
        />
      </div>
      <Link href={articlePath(article.slug)} className="preview-link">
        <h1>{article.title}</h1>
        <p>{article.description}</p>
        <span>Read more...</span>
        <TagList tags={article.tags} />
      </Link>
    </div>
  );
}
