import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArticlePreview } from "@/components/article-preview";
import { listArticles, popularTags } from "@/lib/articles";
import { getCurrentUser } from "@/lib/auth";
import { sanitizeText } from "@/lib/params";
import { homePath } from "@/lib/paths";

type SearchParams = PageProps<"/">["searchParams"];

export default function HomePage({ searchParams }: PageProps<"/">) {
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
            <Suspense fallback={<div className="article-preview">Loading articles...</div>}>
              <Feed searchParams={searchParams} />
            </Suspense>
          </div>
          <div className="col-md-3">
            <div className="sidebar">
              <p>Popular Tags</p>
              <Suspense fallback={<div>Loading tags...</div>}>
                <PopularTags />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

async function Feed({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const tag = typeof query.tag === "string" && query.tag !== "" ? sanitizeText(query.tag) : undefined;
  const requested = Number(query.page ?? 1);
  const page = Number.isInteger(requested) && requested > 0 && requested <= 1_000_000 ? requested : 1;

  const user = await getCurrentUser();
  const { articles, pageCount } = await listArticles({ tag, page, viewerId: user?.id ?? null });

  return (
    <>
      <div className="feed-toggle">
        <ul className="nav nav-pills outline-active">
          <li className="nav-item">
            <Link className={tag ? "nav-link" : "nav-link active"} href="/">
              Global Feed
            </Link>
          </li>
          {tag && (
            <li className="nav-item">
              <Link className="nav-link active" href={homePath(tag)}>
                # {tag}
              </Link>
            </li>
          )}
        </ul>
      </div>
      {articles.length === 0 ? (
        <div className="article-preview">No articles are here... yet.</div>
      ) : (
        articles.map((article) => <ArticlePreview key={article.id} article={article} />)
      )}
      {pageCount > 1 && (
        <ul className="pagination">
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
            <li key={n} className={n === page ? "page-item active" : "page-item"}>
              <Link className="page-link" href={homePath(tag, n)}>
                {n}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

async function PopularTags() {
  // ビルド時に事前レンダリングせず、リクエストごとに読む
  await connection();
  const tags = await popularTags();
  return (
    <div className="tag-list">
      {tags.map((tag) => (
        <Link key={tag} href={homePath(tag)} className="tag-pill tag-default">
          {tag}
        </Link>
      ))}
    </div>
  );
}
