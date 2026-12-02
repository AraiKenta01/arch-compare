"use client";

import { useTransition } from "react";
import { deleteArticle } from "@/actions/article";

export function DeleteButton({ articleId }: { articleId: number }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className="btn btn-sm btn-outline-danger"
      onClick={() => startTransition(() => deleteArticle(articleId))}
      disabled={pending}
    >
      Delete Article
    </button>
  );
}
