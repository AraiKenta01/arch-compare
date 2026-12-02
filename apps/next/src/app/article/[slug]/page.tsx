import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AuthorInfo } from "@/components/author-info";
import { DeleteButton } from "@/components/delete-button";
import { FavoriteButton } from "@/components/favorite-button";
import { TagList } from "@/components/tag-list";
import { getArticle, type Article } from "@/lib/articles";
import { getCurrentUser } from "@/lib/auth";
import { decodeSlug } from "@/lib/params";
import { editorPath } from "@/lib/paths";

export default function ArticlePage({ params }: PageProps<"/article/[slug]">) {
  return (
    <div className="article-page">
      <Suspense
        fallback={
          <div className="container page">
            <p>Loading article...</p>
          </div>
        }
      >
        <ArticleView params={params} />
      </Suspense>
    </div>
  );
}

async function ArticleView({ params }: { params: PageProps<"/article/[slug]">["params"] }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const article = await getArticle(decodeSlug(slug), user?.id ?? null);
  if (!article) notFound();
  const isAuthor = user?.id === article.authorId;

  return (
    <>
      <div className="banner">
        <div className="container">
          <h1>{article.title}</h1>
          <ArticleMeta article={article} isAuthor={isAuthor} position="post" />
        </div>
      </div>
      <div className="container page">
        <div className="row article-content">
          <div className="col-md-12">
            {/* react-markdown は本文中の生HTMLを実行せず、エスケープする */}
            <Markdown remarkPlugins={[remarkGfm]}>{article.body}</Markdown>
            <TagList tags={article.tags} />
          </div>
        </div>
        <hr />
        <div className="article-actions">
          <ArticleMeta article={article} isAuthor={isAuthor} position="article" />
        </div>
      </div>
    </>
  );
}

function ArticleMeta({ article, isAuthor, position }: { article: Article; isAuthor: boolean; position: "post" | "article" }) {
  return (
    <div className="article-meta">
      <AuthorInfo article={article} />
      {isAuthor ? (
        <>
          <Link className="btn btn-sm btn-outline-secondary" href={editorPath(article.slug)}>
            Edit Article
          </Link>{" "}
          <DeleteButton articleId={article.id} />
        </>
      ) : (
        <FavoriteButton
          variant={position}
          articleId={article.id}
          favorited={article.favorited}
          count={article.favoritesCount}
        />
      )}
    </div>
  );
}
