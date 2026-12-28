import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { festivals, news, provinces } from "@/db/schema";
import type { Field, Option } from "@/components/forms";

const festivalOptions = async (): Promise<Option[]> =>
  (await db.select().from(festivals).orderBy(desc(festivals.id))).map((f) => ({ value: f.id, label: f.title }));

type Config = { title: string; columns: string[]; hint?: string; fields: () => Promise<Field[]> | Field[] };

const slugField: Field = { name: "slug", label: "نشانی (slug)", hint: "حروف کوچک، عدد و خط تیره" };
const windowFields: Field[] = [
  { name: "startsAt", label: "شروع نمایش", type: "datetime", nullable: true },
  { name: "endsAt", label: "پایان نمایش", type: "datetime", nullable: true },
];

export const ADMIN_PAGES: Record<string, Config> = {
  festivals: {
    title: "جشنواره‌ها",
    columns: ["title", "status", "submissionEnd"],
    fields: () => [
      { name: "title", label: "عنوان" },
      slugField,
      { name: "status", label: "وضعیت", type: "select", default: "draft", options: [{ value: "draft", label: "پیش‌نویس" }, { value: "published", label: "منتشرشده" }, { value: "closed", label: "بسته" }, { value: "archived", label: "بایگانی" }] },
      { name: "blindJudging", label: "داوری بی‌نام", type: "checkbox", default: true },
      { name: "submissionStart", label: "شروع ارسال اثر", type: "datetime", hint: "تقویم مرورگر (میلادی)" },
      { name: "submissionEnd", label: "پایان ارسال اثر", type: "datetime" },
      { name: "summary", label: "خلاصه", type: "textarea" },
      { name: "description", label: "شرح و مقررات", type: "textarea" },
      { name: "coverMediaId", label: "تصویر", type: "image", nullable: true },
    ],
  },
  categories: {
    title: "بخش‌های جشنواره",
    columns: ["festivalId", "title", "maxFiles"],
    fields: async () => [
      { name: "festivalId", label: "جشنواره", type: "select", numeric: true, options: await festivalOptions() },
      { name: "title", label: "عنوان بخش" },
      { name: "allowedKinds", label: "انواع فایل", default: "image,video,audio,document", hint: "ترکیبی از image,video,audio,document" },
      { name: "maxFiles", label: "حداکثر تعداد فایل", type: "number", default: 5 },
      { name: "description", label: "توضیح", type: "textarea" },
    ],
  },
  criteria: {
    title: "معیارهای داوری",
    columns: ["festivalId", "title", "maxScore", "weight"],
    fields: async () => [
      { name: "festivalId", label: "جشنواره", type: "select", numeric: true, options: await festivalOptions() },
      { name: "title", label: "عنوان معیار" },
      { name: "maxScore", label: "سقف امتیاز", type: "number", default: 20 },
      { name: "weight", label: "ضریب", type: "number", default: 1 },
      { name: "sortOrder", label: "ترتیب", type: "number", default: 0 },
      { name: "description", label: "توضیح", type: "textarea" },
    ],
  },
  news: {
    title: "اخبار",
    columns: ["title", "status", "publishedAt"],
    fields: () => [
      { name: "title", label: "عنوان" },
      slugField,
      { name: "status", label: "وضعیت", type: "select", default: "draft", options: [{ value: "draft", label: "پیش‌نویس" }, { value: "published", label: "منتشرشده" }] },
      { name: "publishedAt", label: "زمان انتشار", type: "datetime", optional: true },
      { name: "summary", label: "خلاصه", type: "textarea" },
      { name: "body", label: "متن (هر پاراگراف با یک خط خالی)", type: "textarea" },
      { name: "imageMediaId", label: "تصویر", type: "image", nullable: true },
    ],
  },
  featured: {
    title: "اسلایدر اخبار ویژه",
    hint: "فقط اخبار منتشرشده و فعال در بازه زمانی نمایش داده می‌شوند. ترتیب کوچک‌تر، اول.",
    columns: ["newsId", "sortOrder", "isActive"],
    fields: async () => [
      { name: "newsId", label: "خبر", type: "select", numeric: true, options: (await db.select({ id: news.id, title: news.title }).from(news).orderBy(desc(news.id)).limit(300)).map((n) => ({ value: n.id, label: n.title })) },
      { name: "sortOrder", label: "ترتیب", type: "number", default: 0 },
      { name: "isActive", label: "فعال", type: "checkbox", default: true },
      ...windowFields,
    ],
  },
  announcements: {
    title: "اطلاعیه‌ها و نوار خبر",
    hint: "سرعت و روشن/خاموش بودن نوار خبر در «تنظیمات» است.",
    columns: ["title", "showInTicker", "isActive", "priority"],
    fields: () => [
      { name: "title", label: "عنوان" },
      { name: "linkUrl", label: "پیوند (اختیاری)", nullable: true },
      { name: "priority", label: "اولویت", type: "number", default: 0 },
      { name: "showInTicker", label: "نمایش در نوار خبر", type: "checkbox", default: true },
      { name: "isActive", label: "فعال", type: "checkbox", default: true },
      ...windowFields,
      { name: "body", label: "متن", type: "textarea" },
    ],
  },
  pages: {
    title: "صفحات سایت",
    columns: ["title", "slug", "isPublished"],
    fields: () => [
      { name: "title", label: "عنوان" },
      slugField,
      { name: "sortOrder", label: "ترتیب منو", type: "number", default: 0 },
      { name: "isPublished", label: "منتشرشده", type: "checkbox", default: false },
      { name: "showInMenu", label: "نمایش در منو", type: "checkbox", default: true },
      { name: "body", label: "متن", type: "textarea" },
    ],
  },
  provinces: { title: "استان‌ها", columns: ["name"], fields: () => [{ name: "name", label: "نام استان" }] },
  counties: {
    title: "شهرستان‌ها",
    columns: ["name", "provinceId"],
    fields: async () => [
      { name: "provinceId", label: "استان", type: "select", numeric: true, options: (await db.select().from(provinces).orderBy(asc(provinces.name))).map((p) => ({ value: p.id, label: p.name })) },
      { name: "name", label: "نام شهرستان" },
    ],
  },
};
