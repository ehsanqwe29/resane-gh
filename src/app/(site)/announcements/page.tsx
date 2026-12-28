import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Paragraphs, PageTitle } from "@/components/ui";
import { getAnnouncements } from "@/lib/content";
import { formatDate } from "@/lib/normalize";

export const metadata: Metadata = { title: "اطلاعیه‌ها" };

export default async function Announcements() {
  const items = await getAnnouncements(false, 100);
  return (
    <div className="container-x max-w-3xl py-8">
      <PageTitle title="اطلاعیه‌ها" />
      <div className="space-y-4">
        {items.map((a) => (
          <article key={a.id} id={`a-${a.id}`} className="card scroll-mt-20">
            <h2 className="text-lg font-bold break-words">{a.title}</h2>
            <p className="mb-3 text-xs text-ink/50">{formatDate(a.createdAt)}</p>
            <Paragraphs text={a.body} />
            {a.linkUrl && <Link href={a.linkUrl} className="mt-2 inline-block font-semibold text-teal">ادامه مطلب</Link>}
          </article>
        ))}
        {!items.length && <Empty>اطلاعیه‌ای وجود ندارد.</Empty>}
      </div>
    </div>
  );
}
