import { count, desc } from "drizzle-orm";
import type { Metadata } from "next";
import { db } from "@/db";
import { news } from "@/db/schema";
import { NewsCard } from "@/components/cards";
import { Empty, Pager, PageTitle } from "@/components/ui";
import { publishedNews } from "@/lib/content";

export const metadata: Metadata = { title: "اخبار" };

export default async function NewsList({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(Number((await searchParams).page) || 1, 1);
  const items = await db.select().from(news).where(publishedNews()).orderBy(desc(news.publishedAt)).limit(12).offset((page - 1) * 12);
  const [{ n }] = await db.select({ n: count() }).from(news).where(publishedNews());
  return (
    <div className="container-x py-8">
      <PageTitle title="اخبار" />
      {items.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((i) => <NewsCard key={i.id} item={i} />)}</div>
      ) : (
        <Empty>خبری منتشر نشده است.</Empty>
      )}
      <Pager page={page} total={n} size={12} />
    </div>
  );
}
