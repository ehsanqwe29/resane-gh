import Link from "next/link";
import { formatDate } from "@/lib/normalize";

export function NewsCard({ item }: { item: { slug: string; title: string; summary: string; imageMediaId: string | null; publishedAt: Date } }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      {item.imageMediaId ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/media/${item.imageMediaId}`} alt="" className="h-40 w-full object-cover sm:h-44" loading="lazy" />
      ) : (
        <div className="h-40 bg-gradient-to-br from-ink-soft to-teal sm:h-44" />
      )}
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

export function FestivalCard({
  f,
}: {
  f: { slug: string; title: string; summary: string; status: string; submissionStart: Date; submissionEnd: Date };
}) {
  const now = new Date();
  const state =
    f.status !== "published" || f.submissionEnd < now ? "پایان مهلت ارسال" : f.submissionStart > now ? "به‌زودی" : "در حال دریافت اثر";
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
