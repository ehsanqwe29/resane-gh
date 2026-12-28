import type { Field, Values } from "@/components/forms";
import { CATEGORIES, CRITERIA, PROVINCES, store } from "./fake-data";
import { festivalTitle } from "./fake-data";

export type ResourceConfig = {
  title: string;
  fields: Field[];
  columns: string[];
  items: (Values & { id: number })[];
  readOnly?: boolean;
  hint?: string;
};

const text = (name: string, label: string, extra: Partial<Field> = {}): Field => ({ name, label, ...extra });
const select = (name: string, label: string, options: { value: string | number; label: string }[], extra: Partial<Field> = {}): Field => ({ name, label, type: "select", options, ...extra });

function baseItems<T extends object>(items: T[]): (Values & { id: number })[] {
  return JSON.parse(JSON.stringify(items)) as (Values & { id: number })[];
}

/** پیکربندی جداول مدیریتی Demo؛ هیچ کوئری یا جدول واقعی وجود ندارد. */
export function getResourceConfig(resource: string): ResourceConfig | null {
  const s = store();
  if (resource === "festivals") {
    return {
      title: "جشنواره‌ها",
      fields: [
        text("title", "عنوان"),
        text("slug", "نشانه (slug)"),
        text("summary", "خلاصه"),
        text("description", "توضیحات", { type: "textarea" }),
        select("status", "وضعیت", [{ value: "draft", label: "پیش‌نویس" }, { value: "published", label: "منتشرشده" }, { value: "closed", label: "بسته" }, { value: "archived", label: "بایگانی" }]),
        text("submissionStart", "شروع ارسال", { type: "datetime" }),
        text("submissionEnd", "پایان ارسال", { type: "datetime" }),
        { name: "blindJudging", label: "داوری کور", type: "checkbox" },
      ],
      columns: ["title", "status", "submissionEnd"],
      items: baseItems(s.festivals),
    };
  }
  if (resource === "news") {
    return {
      title: "اخبار",
      fields: [
        text("title", "عنوان"), text("slug", "نشانه"), text("summary", "خلاصه"),
        text("body", "متن", { type: "textarea" }),
        select("status", "وضعیت", [{ value: "draft", label: "پیش‌نویس" }, { value: "published", label: "منتشرشده" }]),
        { name: "featured", label: "نمایش در اسلایدر", type: "checkbox" },
      ],
      columns: ["title", "status", "publishedAt"],
      items: baseItems(s.news),
    };
  }
  if (resource === "announcements") {
    return {
      title: "اطلاعیه و نوار خبر",
      fields: [
        text("title", "عنوان"), text("body", "متن", { type: "textarea" }), text("linkUrl", "لینک", { optional: true }),
        { name: "showInTicker", label: "نمایش در نوار خبر", type: "checkbox" },
        { name: "isActive", label: "فعال", type: "checkbox" }, text("priority", "اولویت", { type: "number", numeric: true }),
      ],
      columns: ["title", "isActive", "showInTicker", "priority"],
      items: baseItems(s.announcements),
    };
  }
  if (resource === "pages") {
    return {
      title: "صفحات سایت",
      fields: [
        text("title", "عنوان"), text("slug", "نشانه"), text("body", "متن", { type: "textarea" }),
        { name: "isPublished", label: "منتشرشده", type: "checkbox" }, { name: "showInMenu", label: "نمایش در منو", type: "checkbox" },
        text("sortOrder", "ترتیب", { type: "number", numeric: true }),
      ],
      columns: ["title", "slug", "isPublished", "showInMenu"],
      items: baseItems(s.pages),
    };
  }
  if (resource === "users") {
    return {
      title: "کاربران و نقش‌ها",
      fields: [
        text("fullName", "نام"), text("mobile", "موبایل", { type: "tel" }),
        select("roles", "نقش", [{ value: "superadmin", label: "مدیر ارشد" }, { value: "admin", label: "مدیر" }, { value: "editor", label: "سردبیر" }, { value: "secretary", label: "دبیرخانه" }, { value: "judge", label: "داور" }, { value: "participant", label: "شرکت‌کننده" }]),
        { name: "active", label: "فعال", type: "checkbox" }, text("province", "استان"), text("county", "شهرستان"),
      ],
      columns: ["fullName", "mobile", "roles", "active"],
      items: baseItems(s.users.map(({ password: _password, ...u }) => u)),
    };
  }
  if (resource === "categories") {
    const fields = [text("title", "بخش"), text("festival", "جشنواره"), text("description", "توضیحات"), text("maxFiles", "حداکثر فایل", { type: "number" }), text("allowedKinds", "نوع فایل")];
    return { title: "بخش‌ها (خواندنی)", fields, columns: ["title", "festival", "maxFiles", "allowedKinds"], items: baseItems(CATEGORIES.map((c) => ({ ...c, festival: festivalTitle(c.festivalId) }))), readOnly: true, hint: "در Demo فقط داده‌های ساختگی نمایش داده می‌شود؛ ویرایش سرور فعال نیست." };
  }
  if (resource === "criteria") {
    const fields = [text("title", "معیار"), text("festival", "جشنواره"), text("maxScore", "حداکثر امتیاز", { type: "number" }), text("weight", "ضریب", { type: "number" })];
    return { title: "معیارهای داوری (خواندنی)", fields, columns: ["title", "festival", "maxScore", "weight"], items: baseItems(CRITERIA.map((c) => ({ ...c, festival: festivalTitle(c.festivalId) }))), readOnly: true, hint: "معیارها صرفاً برای نمایش فرم داوری در داده ساختگی تعریف شده‌اند." };
  }
  if (resource === "featured") {
    const fields = [text("title", "خبر"), text("slug", "نشانه")];
    return { title: "اسلایدر ویژه (خواندنی)", fields, columns: ["title", "slug"], items: baseItems(s.news.filter((n) => n.featured && n.status === "published").map((n) => ({ id: n.id, title: n.title, slug: n.slug }))), readOnly: true, hint: "برای تغییر اسلایدر، بخش اخبار را ویرایش کنید." };
  }
  if (resource === "provinces") {
    const fields = [text("name", "استان"), text("countyCount", "تعداد شهرستان", { type: "number" })];
    return { title: "استان‌ها (خواندنی)", fields, columns: ["name", "countyCount"], items: baseItems(PROVINCES.map((p, i) => ({ id: i + 1, name: p.name, countyCount: p.counties.length }))), readOnly: true };
  }
  if (resource === "counties") {
    const fields = [text("name", "شهرستان"), text("province", "استان")];
    return { title: "شهرستان‌ها (خواندنی)", fields, columns: ["name", "province"], items: baseItems(PROVINCES.flatMap((p) => p.counties.map((name, i) => ({ id: `${p.name}-${name}`, province: p.name, name })))), readOnly: true };
  }
  return null;
}
