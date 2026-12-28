import { and, asc, eq, ne } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { evaluationCriteria, festivalCategories, festivals } from "@/db/schema";
import { Empty, Paragraphs } from "@/components/ui";
import { formatDate } from "@/lib/normalize";

export default async function Festival({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const [f] = await db.select().from(festivals).where(and(eq(festivals.slug, slug), ne(festivals.status, "draft")));
  if (!f) notFound();
  const categories = await db.select().from(festivalCategories).where(eq(festivalCategories.festivalId, f.id)).orderBy(asc(festivalCategories.id));
  const criteria = await db.select().from(evaluationCriteria).where(eq(evaluationCriteria.festivalId, f.id)).orderBy(asc(evaluationCriteria.sortOrder));
  const now = new Date();
  const open = f.status === "published" && f.submissionStart <= now && f.submissionEnd >= now;
  return (
    <div className="container-x max-w-4xl space-y-8 py-8">
      {f.coverMediaId && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/media/${f.coverMediaId}`} alt="" className="max-h-72 w-full rounded-2xl object-cover sm:max-h-96" />
      )}
      <header>
        <h1 className="text-2xl font-black sm:text-3xl">{f.title}</h1>
        <p className="mt-2 text-sm leading-7 text-ink/70 sm:text-base">{f.summary}</p>
        <p className="mt-2 text-sm">مهلت ارسال: {formatDate(f.submissionStart, true)} تا {formatDate(f.submissionEnd, true)}</p>
        {open && <Link href="/dashboard/submissions/new" className="btn-accent mt-4 w-full sm:w-auto">ارسال اثر</Link>}
      </header>
      <Paragraphs text={f.description} />
      <section>
        <h2 className="mb-3 text-xl font-bold">بخش‌ها</h2>
        {categories.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {categories.map((c) => (
              <li key={c.id} className="card">
                <h3 className="font-bold">{c.title}</h3>
                <p className="text-sm text-ink/70">{c.description}</p>
                <p className="mt-2 text-xs text-ink/50">حداکثر {c.maxFiles.toLocaleString("fa-IR")} فایل</p>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>بخشی تعریف نشده است.</Empty>
        )}
      </section>
      {criteria.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-bold">معیارهای داوری</h2>
          <ul className="card list-inside list-disc space-y-1">
            {criteria.map((c) => <li key={c.id}>{c.title} <span className="text-xs text-ink/50">(ضریب {c.weight.toLocaleString("fa-IR")})</span></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
