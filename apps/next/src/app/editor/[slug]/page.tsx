import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { EditorForm } from "@/components/editor-form";
import { EditorPageLayout } from "@/components/editor-page";
import { ResetOnNavigation } from "@/components/reset-on-navigation";
import { getArticle } from "@/lib/articles";
import { getCurrentUser } from "@/lib/auth";
import { decodeSlug } from "@/lib/params";

export default function EditArticlePage({ params }: PageProps<"/editor/[slug]">) {
  return (
    <EditorPageLayout>
      <Suspense fallback={<p>Loading...</p>}>
        <EditArticle params={params} />
      </Suspense>
    </EditorPageLayout>
  );
}

async function EditArticle({ params }: { params: PageProps<"/editor/[slug]">["params"] }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { slug } = await params;
  const article = await getArticle(decodeSlug(slug), user.id);
  if (!article) notFound();
  if (article.authorId !== user.id) redirect("/");

  const { title, description, body, tags } = article;
  return (
    <ResetOnNavigation>
      <EditorForm key={article.id} articleId={article.id} initial={{ title, description, body, tagList: tags.join(", ") }} />
    </ResetOnNavigation>
  );
}
