import { notFound } from "next/navigation";
import { Paragraphs } from "@/components/ui";
import { newsBySlug } from "@/lib/fake-data";
import { formatDate } from "@/lib/normalize";

export default async function NewsItem({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = newsBySlug(decodeURIComponent(slug));
  if (!item || item.status !== "published") notFound();
  return (
    <article className="container-x max-w-3xl py-8">
      <span className="badge mb-3">خبر نمایشی</span>
      <time className="block text-sm text-ink/50">{formatDate(item.publishedAt)}</time>
      <h1 className="my-3 text-3xl font-black leading-snug">{item.title}</h1>
      <p className="mb-6 text-lg text-ink/70">{item.summary}</p>
      <Paragraphs text={item.body} />
    </article>
  );
}
