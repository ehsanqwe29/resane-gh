import { ApiForm } from "@/components/forms";
import { PageTitle } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { ASSIGNMENTS, store } from "@/lib/fake-data";

export default async function Judges() {
  await requirePage("judge.manage");
  const judges = store().users.filter((u) => u.roles.includes("judge"));
  return (
    <div className="space-y-5">
      <PageTitle title="داوران (نمایشی)" />
      <section className="card">
        <h2 className="mb-3 font-bold">افزودن داور از کاربر موجود</h2>
        <ApiForm endpoint="/api/admin/judges" submitLabel="افزودن نمایشی" reset fields={[{ name: "mobile", label: "شماره موبایل کاربر", type: "tel" }, { name: "expertise", label: "تخصص (ساختگی)", optional: true }]} />
      </section>
      <div className="table-wrap"><table className="table"><thead><tr><th>نام</th><th>موبایل</th><th>تخصص</th><th>ارجاعات</th><th>وضعیت</th></tr></thead><tbody>
        {judges.map((j) => <tr key={j.id}><td>{j.fullName}</td><td dir="ltr">{j.mobile}</td><td>{j.expertise || "—"}</td><td>{ASSIGNMENTS.filter((a) => a.submissionId === 105).length.toLocaleString("fa-IR")}</td><td>{j.active ? "فعال" : "غیرفعال"}</td></tr>)}
        {!judges.length && <tr><td colSpan={5} className="py-8 text-center text-ink/50">داوری ثبت نشده است.</td></tr>}
      </tbody></table></div>
    </div>
  );
}
