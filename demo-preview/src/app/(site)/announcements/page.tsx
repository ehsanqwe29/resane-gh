import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Paragraphs, PageTitle } from "@/components/ui";
import { activeAnnouncements } from "@/lib/fake-data";
import { formatDate } from "@/lib/normalize";

export const metadata: Metadata = { title: "اطلاعیه‌ها" };

export default function Announcements() {
  const items = activeAnnouncements();
  return (
    <div className="container-x max-w-3xl py-8">
      <PageTitle title="اطلاعیه‌ها" />
      <div className="space-y-4">
        {items.map((a) => (
          <article key={a.id} id={`a-${a.id}`} className="card scroll-mt-4">
            <h2 className="text-lg font-bold">{a.title}</h2>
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
