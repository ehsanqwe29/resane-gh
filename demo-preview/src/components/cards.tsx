import Link from "next/link";
import { formatDate } from "@/lib/normalize";

export function NewsCard({ item }: { item: { slug: string; title: string; summary: string; publishedAt: string } }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-40 bg-gradient-to-br from-ink-soft to-teal sm:h-44">
        <span className="absolute bottom-3 right-3 badge bg-white/90">خبر نمایشی</span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <time className="text-xs text-ink/50">{formatDate(item.publishedAt)}</time>
        <h3 className="font-bold leading-7 break-words">
          <Link href={`/news/${item.slug}`} className="hover:text-teal">{item.title}</Link>
        </h3>
        <p className="line-clamp-3 text-sm leading-7 text-ink/70">{item.summary}</p>
      </div>
    </article>
  );
}

export function FestivalCard({ f }: { f: { slug: string; title: string; summary: string; status: string; submissionStart: string; submissionEnd: string } }) {
  const now = new Date();
  const start = new Date(f.submissionStart);
  const end = new Date(f.submissionEnd);
  const state = f.status !== "published" || end < now ? "پایان مهلت ارسال" : start > now ? "به‌زودی" : "در حال دریافت اثر";
  return (
    <article className="card flex flex-col gap-3">
      <span className="badge self-start">{state}</span>
      <h3 className="text-lg font-bold break-words">
        <Link href={`/festivals/${f.slug}`} className="hover:text-teal">{f.title}</Link>
      </h3>
      <p className="line-clamp-3 flex-1 text-sm leading-7 text-ink/70">{f.summary}</p>
      <p className="border-t border-ink/10 pt-3 text-xs text-ink/60">
        ارسال اثر: {formatDate(f.submissionStart)} تا {formatDate(f.submissionEnd)}
      </p>
    </article>
  );
}
