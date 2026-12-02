"use client";

import { useActionState } from "react";
import { saveArticle } from "@/actions/article";
import { ErrorMessages } from "@/components/error-messages";
import type { ArticleInput } from "@/lib/article-input";

export function EditorForm({ articleId, initial }: { articleId: number | null; initial: ArticleInput }) {
  const [state, formAction, pending] = useActionState(saveArticle.bind(null, articleId), {
    values: initial,
    errors: [],
  });
  const { values } = state;
  return (
    <>
      <ErrorMessages errors={state.errors} />
      {/* React はアクション完了後にフォームを defaultValue へ戻すので、送信された値を返して保持する */}
      <form action={formAction}>
        <fieldset>
          <fieldset className="form-group">
            <input
              type="text"
              name="title"
              className="form-control form-control-lg"
              placeholder="Article Title"
              defaultValue={values.title}
            />
          </fieldset>
          <fieldset className="form-group">
            <input
              type="text"
              name="description"
              className="form-control"
              placeholder="What's this article about?"
              defaultValue={values.description}
            />
          </fieldset>
          <fieldset className="form-group">
            <textarea
              name="body"
              className="form-control"
              rows={8}
              placeholder="Write your article (in markdown)"
              defaultValue={values.body}
            />
          </fieldset>
          <fieldset className="form-group">
            <input
              type="text"
              name="tagList"
              className="form-control"
              placeholder="Enter tags"
              defaultValue={values.tagList}
            />
          </fieldset>
          <button className="btn btn-lg pull-xs-right btn-primary" disabled={pending}>
            Publish Article
          </button>
        </fieldset>
      </form>
    </>
  );
}
