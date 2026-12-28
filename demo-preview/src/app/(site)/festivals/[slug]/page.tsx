import Link from "next/link";
import { notFound } from "next/navigation";
import { Empty, Paragraphs } from "@/components/ui";
import { categoriesOf, criteriaOf, festivalBySlug } from "@/lib/fake-data";
import { formatDate } from "@/lib/normalize";

export default async function Festival({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = festivalBySlug(decodeURIComponent(slug));
  if (!f || f.status === "draft") notFound();
  const categories = categoriesOf(f.id);
  const criteria = criteriaOf(f.id);
  const now = new Date();
  const open = f.status === "published" && new Date(f.submissionStart) <= now && new Date(f.submissionEnd) >= now;
  return (
    <div className="container-x max-w-4xl space-y-8 py-8">
      <header>
        <span className="badge mb-3">فراخوان نمایشی</span>
        <h1 className="text-3xl font-black">{f.title}</h1>
        <p className="mt-2 text-ink/70">{f.summary}</p>
        <p className="mt-2 text-sm">مهلت ارسال: {formatDate(f.submissionStart)} تا {formatDate(f.submissionEnd)}</p>
        {open ? <Link href="/dashboard/submissions/new" className="btn-accent mt-4">ارسال اثر نمایشی</Link> : <p className="mt-4 text-sm text-ink/50">مهلت ارسال در این داده ساختگی بسته است.</p>}
      </header>
      <Paragraphs text={f.description} />
      <section>
        <h2 className="mb-3 text-xl font-bold">بخش‌ها</h2>
        {categories.length ? <ul className="grid gap-3 sm:grid-cols-2">{categories.map((c) => <li key={c.id} className="card"><h3 className="font-bold">{c.title}</h3><p className="text-sm text-ink/70">{c.description}</p><p className="mt-2 text-xs text-ink/50">حداکثر {c.maxFiles.toLocaleString("fa-IR")} فایل · {c.allowedKinds}</p></li>)}</ul> : <Empty>بخشی تعریف نشده است.</Empty>}
      </section>
      {criteria.length > 0 && <section><h2 className="mb-3 text-xl font-bold">معیارهای داوری</h2><ul className="card list-inside list-disc space-y-1">{criteria.map((c) => <li key={c.id}>{c.title} <span className="text-xs text-ink/50">(ضریب {c.weight.toLocaleString("fa-IR")})</span></li>)}</ul></section>}
    </div>
  );
}
