import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { decodeSlug } from "@/lib/params";

// Cache Components ではページの描画前に 200 でシェルが送られるため、
// ページ内の notFound() ではステータスが 404 にならない。描画前にここで存在確認をする。
export async function proxy(request: NextRequest) {
  const slug = decodeSlug(request.nextUrl.pathname.split("/")[2]);
  const [article] = await db.select({ id: articles.id }).from(articles).where(eq(articles.slug, slug)).limit(1);
  if (article) return NextResponse.next();
  return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
}

export const config = {
  matcher: ["/article/:slug", "/editor/:slug"],
};
