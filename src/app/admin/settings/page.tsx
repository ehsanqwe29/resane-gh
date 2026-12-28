import { ApiForm } from "@/components/forms";
import { PageTitle } from "@/components/ui";
import { requirePage } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export default async function Settings() {
  await requirePage("settings.manage");
  const s = await getSettings();
  return (
    <div>
      <PageTitle title="تنظیمات سامانه" />
      <div className="card">
        <ApiForm
          endpoint="/api/admin/settings"
          method="PUT"
          submitLabel="ذخیره تنظیمات"
          row={s}
          fields={[
            { name: "siteName", label: "نام سامانه" },
            { name: "tagline", label: "شعار", optional: true },
            { name: "heroTitle", label: "تیتر اصلی صفحه نخست" },
            { name: "heroText", label: "متن معرفی", type: "textarea" },
            { name: "tickerEnabled", label: "نمایش نوار خبر", type: "checkbox" },
            { name: "tickerSeconds", label: "مدت یک دور نوار خبر (ثانیه)", type: "number" },
            { name: "sliderSeconds", label: "مکث هر اسلاید (ثانیه)", type: "number" },
            { name: "contactPhone", label: "تلفن", optional: true },
            { name: "contactEmail", label: "ایمیل", optional: true },
            { name: "address", label: "نشانی", optional: true },
            { name: "footerText", label: "متن پانویس", optional: true },
          ]}
        />
      </div>
    </div>
  );
}
