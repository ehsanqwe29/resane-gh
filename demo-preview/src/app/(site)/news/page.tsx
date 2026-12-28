import type { Metadata } from "next";
import { NewsCard } from "@/components/cards";
import { Empty, Pager, PageTitle } from "@/components/ui";
import { publishedNews } from "@/lib/fake-data";

export const metadata: Metadata = { title: "اخبار" };

export default async function NewsList({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(Number((await searchParams).page) || 1, 1);
  const all = publishedNews();
  const items = all.slice((page - 1) * 12, page * 12);
  return (
    <div className="container-x py-8">
      <PageTitle title="اخبار" />
      {items.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((i) => <NewsCard key={i.id} item={i} />)}</div> : <Empty>خبری منتشر نشده است.</Empty>}
      <Pager page={page} total={all.length} size={12} />
    </div>
  );
}
