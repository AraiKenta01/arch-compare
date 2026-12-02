import type { ArticlePreview } from "@/lib/articles";
import { formatDate } from "@/lib/format";

export function AuthorInfo({ article }: { article: ArticlePreview }) {
  return (
    <>
      {article.author.image && (
        <a>
          {/* 任意の外部URLなので next/image は使わない */}
          <img src={article.author.image} alt="" />
        </a>
      )}
      <div className="info">
        <a className="author">{article.author.username}</a>
        <span className="date">{formatDate(article.createdAt)}</span>
      </div>
    </>
  );
}
