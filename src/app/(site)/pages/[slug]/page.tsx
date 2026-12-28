import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { sitePages } from "@/db/schema";
import { Paragraphs } from "@/components/ui";

export default async function SitePage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const [page] = await db.select().from(sitePages).where(and(eq(sitePages.slug, slug), eq(sitePages.isPublished, true)));
  if (!page) notFound();
  return (
    <article className="container-x max-w-3xl py-6 sm:py-8">
      <h1 className="mb-6 text-2xl font-black sm:text-3xl">{page.title}</h1>
      <Paragraphs text={page.body} />
    </article>
  );
}
