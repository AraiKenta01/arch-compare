"use client";

import { useOptimistic, useTransition } from "react";
import { setFavorite } from "@/actions/favorite";

type Props = {
  articleId: number;
  favorited: boolean;
  count: number;
  /** list: 一覧 / post: 記事詳細の上 / article: 記事詳細の下 */
  variant: "list" | "post" | "article";
};

export function FavoriteButton({ articleId, favorited, count, variant }: Props) {
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic({ favorited, count });
  const style = optimistic.favorited ? "btn-primary" : "btn-outline-primary";

  function toggle() {
    startTransition(async () => {
      const next = !optimistic.favorited;
      setOptimistic({ favorited: next, count: optimistic.count + (next ? 1 : -1) });
      await setFavorite(articleId, next);
    });
  }

  return (
    <button
      type="button"
      className={variant === "list" ? `btn ${style} btn-sm pull-xs-right` : `btn btn-sm ${style}`}
      onClick={toggle}
      disabled={pending}
    >
      {variant === "list" ? (
        <>♥ {optimistic.count}</>
      ) : (
        <>
          ♥&nbsp; {optimistic.favorited ? "Unfavorite" : "Favorite"} {variant === "post" ? "Post" : "Article"}{" "}
          <span className="counter">({optimistic.count})</span>
        </>
      )}
    </button>
  );
}
