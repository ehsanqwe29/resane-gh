import { Empty, PageTitle } from "@/components/ui";
import { SubmissionForm } from "@/components/submission-form";
import { requirePage } from "@/lib/auth";
import { CATEGORIES, PROVINCES, publishedFestivals } from "@/lib/fake-data";

export default async function NewSubmission() {
  await requirePage("submission.create");
  const now = new Date();
  const openFestivals = publishedFestivals().filter((f) => f.status === "published" && new Date(f.submissionStart) <= now && new Date(f.submissionEnd) >= now);
  const openIds = new Set(openFestivals.map((f) => f.id));
  const categories = CATEGORIES.filter((c) => openIds.has(c.festivalId)).map((c) => ({
    ...c,
    festival: publishedFestivals().find((f) => f.id === c.festivalId)?.title ?? "",
  }));
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="ارسال اثر جدید (نمایشی)" />
      {categories.length ? (
        <div className="card">
          <p className="mb-4 text-sm text-ink/60">ابتدا مشخصات را ثبت کنید. انتخاب فایل فقط شبیه‌سازی است و محتوای آن آپلود نمی‌شود.</p>
          <SubmissionForm categories={categories} provinces={PROVINCES} />
        </div>
      ) : <Empty>در حال حاضر هیچ فراخوان باز برای ارسال اثر در داده‌های نمایشی وجود ندارد.</Empty>}
    </div>
  );
}
