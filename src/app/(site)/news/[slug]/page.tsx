import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { news } from "@/db/schema";
import { Paragraphs } from "@/components/ui";
import { publishedNews } from "@/lib/content";
import { formatDate } from "@/lib/normalize";

export default async function NewsItem({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const [item] = await db.select().from(news).where(and(eq(news.slug, slug), publishedNews()));
  if (!item) notFound();
  return (
    <article className="container-x max-w-3xl py-8">
      <time className="text-sm text-ink/50">{formatDate(item.publishedAt)}</time>
      <h1 className="my-3 text-3xl font-black leading-snug">{item.title}</h1>
      <p className="mb-6 text-lg text-ink/70">{item.summary}</p>
      {item.imageMediaId && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/media/${item.imageMediaId}`} alt="" className="mb-6 w-full rounded-2xl" />
      )}
      <Paragraphs text={item.body} />
    </article>
  );
}
