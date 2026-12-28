import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { counties, festivalCategories, festivals, provinces } from "@/db/schema";
import { ApiForm } from "@/components/forms";
import { Empty, PageTitle } from "@/components/ui";
import { requirePage } from "@/lib/auth";

export default async function NewSubmission() {
  await requirePage("submission.create");
  const now = new Date();
  const [categories, provinceRows, countyRows] = await Promise.all([
    db
      .select({ id: festivalCategories.id, title: festivalCategories.title, festival: festivals.title })
      .from(festivalCategories)
      .innerJoin(festivals, eq(festivals.id, festivalCategories.festivalId))
      .where(and(eq(festivals.status, "published"), lte(festivals.submissionStart, now), gte(festivals.submissionEnd, now))),
    db.select().from(provinces).orderBy(asc(provinces.name)),
    db.select().from(counties).orderBy(asc(counties.name)),
  ]);
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="ارسال اثر جدید" />
      {categories.length ? (
        <div className="card">
          <p className="mb-4 text-sm text-ink/60">ابتدا مشخصات را ثبت کنید؛ در مرحله بعد فایل‌ها را بارگذاری و اثر را ارسال می‌کنید.</p>
          <ApiForm
            endpoint="/api/submissions"
            submitLabel="ذخیره و ادامه"
            fields={[
              { name: "categoryId", label: "جشنواره و بخش", type: "select", numeric: true, options: categories.map((c) => ({ value: c.id, label: `${c.festival} — ${c.title}` })) },
              { name: "title", label: "عنوان اثر" },
              { name: "provinceId", label: "استان", type: "select", numeric: true, options: provinceRows.map((p) => ({ value: p.id, label: p.name })) },
              { name: "countyId", label: "شهرستان", type: "select", numeric: true, dependsOn: "provinceId", options: countyRows.map((c) => ({ value: c.id, label: c.name, group: c.provinceId })) },
              { name: "description", label: "توضیحات", type: "textarea" },
            ]}
          />
        </div>
      ) : (
        <Empty>در حال حاضر هیچ فراخوانی برای ارسال اثر باز نیست.</Empty>
      )}
    </div>
  );
}
