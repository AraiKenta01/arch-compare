import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EditorForm } from "@/components/editor-form";
import { EditorPageLayout } from "@/components/editor-page";
import { ResetOnNavigation } from "@/components/reset-on-navigation";
import { getCurrentUser } from "@/lib/auth";

export default function NewArticlePage() {
  return (
    <EditorPageLayout>
      <Suspense fallback={<p>Loading...</p>}>
        <NewArticle />
      </Suspense>
    </EditorPageLayout>
  );
}

async function NewArticle() {
  if (!(await getCurrentUser())) redirect("/login");
  return (
    <ResetOnNavigation>
      <EditorForm articleId={null} initial={{ title: "", description: "", body: "", tagList: "" }} />
    </ResetOnNavigation>
  );
}
