/**
 * ============================================================
 * نسخه نمایشی Resane12 — لایه داده ساختگی
 * ------------------------------------------------------------
 * - تمام داده‌ها کاملاً ساختگی و نمایشی هستند.
 * - هیچ اتصالی به دیتابیس اصلی (PostgreSQL) وجود ندارد.
 * - احراز هویت با کوکی نمایشی انجام می‌شود؛ رمزهای آزمایشی
 *   فقط در حافظه همین Demo نگه داشته می‌شوند و به هیچ
 *   سرویس خارجی ارسال نمی‌شوند. این رمزها «رمز واقعی» نیستند.
 * - هیچ رمز/توکن/کلید محرمانه‌ای در این فایل نیست.
 * ============================================================
 */

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { ROLES, permissionsFor, type Permission, type RoleKey } from "./rbac";
import type { SubmissionStatus } from "./workflow";

/* ------------------------------ انواع ------------------------------ */

export type DemoUser = {
  id: number;
  mobile: string;
  fullName: string;
  password: string; // فقط نمایشی، در حافظه
  roles: RoleKey[];
  province: string;
  county: string;
  active: boolean;
  expertise?: string;
  createdAt: string;
};

export type SessionUser = {
  id: number;
  mobile: string;
  fullName: string;
  roles: RoleKey[];
  roleNames: string[];
  permissions: Permission[];
  province: string;
  county: string;
};

export type Festival = {
  id: number;
  title: string;
  slug: string;
  summary: string;
  description: string;
  status: "draft" | "published" | "closed" | "archived";
  submissionStart: string;
  submissionEnd: string;
  blindJudging: boolean;
};

export type Category = {
  id: number;
  festivalId: number;
  title: string;
  description: string;
  allowedKinds: string;
  maxFiles: number;
};

export type Criterion = {
  id: number;
  festivalId: number;
  title: string;
  description: string;
  maxScore: number;
  weight: number;
};

export type Submission = {
  id: number;
  userId: number;
  festivalId: number;
  categoryId: number;
  province: string;
  county: string;
  title: string;
  description: string;
  status: SubmissionStatus;
  finalScore: number | null;
  submittedAt: string | null;
  createdAt: string;
  files: { id: number; name: string; size: number; kind: string }[];
};

export type NewsItem = {
  id: number;
  title: string;
  slug: string;
  summary: string;
  body: string;
  status: "draft" | "published";
  publishedAt: string;
  featured: boolean;
};

export type Announcement = {
  id: number;
  title: string;
  body: string;
  linkUrl: string | null;
  showInTicker: boolean;
  isActive: boolean;
  priority: number;
  createdAt: string;
};

export type SitePage = {
  id: number;
  slug: string;
  title: string;
  body: string;
  isPublished: boolean;
  showInMenu: boolean;
  sortOrder: number;
};

export type Assignment = {
  id: number;
  submissionId: number;
  submissionTitle: string;
  festival: string;
  status: "assigned" | "completed" | "recused";
  dueAt: string | null;
  score: number | null;
  criteria: Criterion[];
  scores: Record<number, number>;
  comment: string;
  feedback: string;
  locked: boolean;
};

/* ------------------------------ کاربران آزمایشی ------------------------------ */

export const DEMO_USERS: DemoUser[] = [
  {
    id: 1,
    mobile: "09120000001",
    fullName: "مدیر ارشد (نمایشی)",
    password: "admin123",
    roles: ["superadmin"],
    province: "تهران",
    county: "تهران",
    active: true,
    createdAt: "2025-01-05T08:00:00+03:30",
  },
  {
    id: 2,
    mobile: "09120000002",
    fullName: "دبیرخانه (نمایشی)",
    password: "secretary123",
    roles: ["secretary"],
    province: "تهران",
    county: "ری",
    active: true,
    createdAt: "2025-01-06T08:00:00+03:30",
  },
  {
    id: 3,
    mobile: "09120000003",
    fullName: "داور (نمایشی)",
    password: "judge123",
    roles: ["judge"],
    province: "اصفهان",
    county: "اصفهان",
    active: true,
    expertise: "داوری عکس و مستند (ساختگی)",
    createdAt: "2025-01-07T08:00:00+03:30",
  },
  {
    id: 4,
    mobile: "09120000004",
    fullName: "شرکت‌کننده (نمایشی)",
    password: "user123",
    roles: ["participant"],
    province: "فارس",
    county: "شیراز",
    active: true,
    createdAt: "2025-02-01T08:00:00+03:30",
  },
  {
    id: 5,
    mobile: "09120000005",
    fullName: "سردبیر محتوا (نمایشی)",
    password: "editor123",
    roles: ["editor"],
    province: "خراسان رضوی",
    county: "مشهد",
    active: true,
    createdAt: "2025-01-08T08:00:00+03:30",
  },
  {
    id: 6,
    mobile: "09120000006",
    fullName: "شرکت‌کننده دوم (نمایشی)",
    password: "user123",
    roles: ["participant"],
    province: "تهران",
    county: "تهران",
    active: true,
    createdAt: "2025-02-02T08:00:00+03:30",
  },
  {
    id: 7,
    mobile: "09120000007",
    fullName: "شرکت‌کننده سوم (نمایشی)",
    password: "user123",
    roles: ["participant"],
    province: "اصفهان",
    county: "کاشان",
    active: true,
    createdAt: "2025-02-03T08:00:00+03:30",
  },
  {
    id: 8,
    mobile: "09120000008",
    fullName: "شرکت‌کننده چهارم (نمایشی)",
    password: "user123",
    roles: ["participant"],
    province: "خوزستان",
    county: "اهواز",
    active: true,
    createdAt: "2025-02-04T08:00:00+03:30",
  },
];

/* ------------------------------ استان‌ها و شهرستان‌ها ------------------------------ */

export const PROVINCES: { name: string; counties: string[] }[] = [
  { name: "تهران", counties: ["تهران", "ری", "شمیرانات", "ورامین"] },
  { name: "اصفهان", counties: ["اصفهان", "کاشان", "نجف‌آباد"] },
  { name: "فارس", counties: ["شیراز", "مرودشت", "کازرون"] },
  { name: "خراسان رضوی", counties: ["مشهد", "نیشابور", "سبزوار"] },
  { name: "آذربایجان شرقی", counties: ["تبریز", "مراغه", "اهر"] },
  { name: "خوزستان", counties: ["اهواز", "آبادان", "دزفول"] },
  { name: "مازندران", counties: ["ساری", "بابل", "آمل"] },
  { name: "کرمان", counties: ["کرمان", "رفسنجان", "جیرفت"] },
];

/* ------------------------------ جشنواره‌ها ------------------------------ */

export const FESTIVALS: Festival[] = [
  {
    id: 1,
    title: "جشنواره ملی عکس خبری",
    slug: "photo-festival",
    summary: "رقابت عکس‌های خبری از رویدادهای سال؛ داوری کور و شفاف.",
    description:
      "این جشنواره با هدف کشف و حمایت از عکاسان خبری برگزار می‌شود. آثار در دو بخش عکس تکی و گزارش تصویری داوری می‌شوند.\n\nداوری به‌صورت کور انجام می‌شود و نام صاحب اثر در فرایند داوری پنهان می‌ماند.\n\nبرگزیدگان علاوه بر جایزه نقدی، امکان انتشار آثارشان در رسانه‌های همکار را خواهند داشت.",
    status: "published",
    submissionStart: "2026-09-01T00:00:00+03:30",
    submissionEnd: "2027-03-20T23:59:00+03:30",
    blindJudging: true,
  },
  {
    id: 2,
    title: "جشنواره فیلم کوتاه مستند",
    slug: "doc-film-festival",
    summary: "فیلم‌های کوتاه مستند تا ۳۰ دقیقه؛ از ایده تا اکران.",
    description:
      "فیلم‌های کوتاه مستند با موضوع آزاد، تا سقف ۳۰ دقیقه، در این جشنواره پذیرفته می‌شوند.\n\nآثار منتخب در مراسم اختتامیه به نمایش درمی‌آیند و برگزیدگان برای تولید اثر بعدی حمایت می‌شوند.",
    status: "published",
    submissionStart: "2026-10-01T00:00:00+03:30",
    submissionEnd: "2027-04-10T23:59:00+03:30",
    blindJudging: true,
  },
  {
    id: 3,
    title: "جشنواره پادکست و صدای رسانه",
    slug: "podcast-festival",
    summary: "بهترین پادکست‌های فارسی؛ روایت، مصاحبه و گزارش.",
    description:
      "پادکست‌های فارسی در بخش‌های روایت، مصاحبه و گزارش صوتی رقابت می‌کنند.\n\nهر اثر می‌تواند حداکثر ۳ قسمت از یک فصل را شامل شود.",
    status: "published",
    submissionStart: "2026-11-01T00:00:00+03:30",
    submissionEnd: "2027-05-01T23:59:00+03:30",
    blindJudging: false,
  },
  {
    id: 4,
    title: "جشنواره یادداشت و گزارش‌نویسی",
    slug: "writing-festival",
    summary: "یادداشت‌های تحلیلی و گزارش‌های میدانی.",
    description:
      "یادداشت‌های تحلیلی و گزارش‌های میدانی با موضوع رسانه و فرهنگ در این جشنواره داوری می‌شوند.",
    status: "closed",
    submissionStart: "2025-03-01T00:00:00+03:30",
    submissionEnd: "2025-06-30T23:59:00+03:30",
    blindJudging: true,
  },
];

export const CATEGORIES: Category[] = [
  { id: 1, festivalId: 1, title: "عکس تکی", description: "تک‌عکس‌های خبری", allowedKinds: "image", maxFiles: 5 },
  { id: 2, festivalId: 1, title: "گزارش تصویری", description: "مجموعه ۵ تا ۱۰ عکس", allowedKinds: "image", maxFiles: 10 },
  { id: 3, festivalId: 2, title: "مستند کوتاه", description: "تا ۳۰ دقیقه", allowedKinds: "video", maxFiles: 2 },
  { id: 4, festivalId: 3, title: "پادکست روایی", description: "حداکثر ۳ قسمت", allowedKinds: "audio", maxFiles: 3 },
  { id: 5, festivalId: 4, title: "یادداشت تحلیلی", description: "تا ۱۵۰۰ واژه", allowedKinds: "document", maxFiles: 1 },
];

export const CRITERIA: Criterion[] = [
  { id: 1, festivalId: 1, title: "کیفیت فنی", description: "نور، کادربندی و وضوح", maxScore: 20, weight: 1 },
  { id: 2, festivalId: 1, title: "ارزش خبری", description: "اهمیت و تازگی رویداد", maxScore: 20, weight: 2 },
  { id: 3, festivalId: 1, title: "خلاقیت", description: "زاویه دید و روایت", maxScore: 20, weight: 1 },
  { id: 4, festivalId: 2, title: "روایت و ساختار", description: "پیش‌روی داستان", maxScore: 20, weight: 2 },
  { id: 5, festivalId: 2, title: "کیفیت صدا و تصویر", description: "کیفیت فنی تولید", maxScore: 20, weight: 1 },
  { id: 6, festivalId: 3, title: "کیفیت صدا", description: "وضوح و تدوین صوتی", maxScore: 20, weight: 1 },
  { id: 7, festivalId: 3, title: "محتوا و روایت", description: "عمق و جذابیت", maxScore: 20, weight: 2 },
];

/* ------------------------------ آثار ------------------------------ */

export const SUBMISSIONS: Submission[] = [
  {
    id: 101,
    userId: 4,
    festivalId: 1,
    categoryId: 1,
    province: "فارس",
    county: "شیراز",
    title: "صبح بازار وکیل",
    description: "مجموعه‌ای از لحظه‌های صبحگاهی بازار وکیل شیراز؛ نور طلایی و زندگی روزمره.",
    status: "under_review",
    finalScore: null,
    submittedAt: "2025-12-10T10:00:00+03:30",
    createdAt: "2025-12-08T09:00:00+03:30",
    files: [
      { id: 1, name: "bazaar-01.jpg", size: 2450000, kind: "image" },
      { id: 2, name: "bazaar-02.jpg", size: 1980000, kind: "image" },
    ],
  },
  {
    id: 102,
    userId: 4,
    festivalId: 2,
    categoryId: 3,
    province: "فارس",
    county: "شیراز",
    title: "صدای کویر",
    description: "مستند کوتاه درباره زندگی در حاشیه کویر.",
    status: "draft",
    finalScore: null,
    submittedAt: null,
    createdAt: "2025-12-15T09:00:00+03:30",
    files: [{ id: 3, name: "kavir.mp4", size: 52400000, kind: "video" }],
  },
  {
    id: 103,
    userId: 4,
    festivalId: 1,
    categoryId: 2,
    province: "فارس",
    county: "شیراز",
    title: "باران در حرم",
    description: "گزارش تصویری از باران پاییزی در حرم شاهچراغ.",
    status: "awarded",
    finalScore: 87.5,
    submittedAt: "2025-10-02T10:00:00+03:30",
    createdAt: "2025-10-01T09:00:00+03:30",
    files: [{ id: 4, name: "shahcheragh-01.jpg", size: 3100000, kind: "image" }],
  },
  {
    id: 104,
    userId: 4,
    festivalId: 3,
    categoryId: 4,
    province: "فارس",
    county: "شیراز",
    title: "قصه‌های رادیو",
    description: "پادکست روایی درباره خاطرات شنوندگان قدیمی رادیو.",
    status: "needs_revision",
    finalScore: null,
    submittedAt: "2025-11-20T10:00:00+03:30",
    createdAt: "2025-11-18T09:00:00+03:30",
    files: [{ id: 5, name: "radio-stories.mp3", size: 18200000, kind: "audio" }],
  },
  {
    id: 105,
    userId: 6,
    festivalId: 1,
    categoryId: 1,
    province: "تهران",
    county: "تهران",
    title: "متروی شلوغ",
    description: "لحظه‌های انسانی در شلوغی متروی تهران.",
    status: "in_judging",
    finalScore: null,
    submittedAt: "2025-12-01T10:00:00+03:30",
    createdAt: "2025-11-30T09:00:00+03:30",
    files: [{ id: 6, name: "metro.jpg", size: 2200000, kind: "image" }],
  },
  {
    id: 106,
    userId: 7,
    festivalId: 2,
    categoryId: 3,
    province: "اصفهان",
    county: "کاشان",
    title: "خانه‌های گلی",
    description: "مستند درباره معماری گلی کاشان.",
    status: "judged",
    finalScore: 76.25,
    submittedAt: "2025-11-05T10:00:00+03:30",
    createdAt: "2025-11-03T09:00:00+03:30",
    files: [{ id: 7, name: "clay-houses.mp4", size: 61000000, kind: "video" }],
  },
  {
    id: 107,
    userId: 8,
    festivalId: 1,
    categoryId: 1,
    province: "خوزستان",
    county: "اهواز",
    title: "کارون در غروب",
    description: "غروب کارون و قایق‌های ماهیگیران.",
    status: "rejected",
    finalScore: 42.0,
    submittedAt: "2025-10-15T10:00:00+03:30",
    createdAt: "2025-10-14T09:00:00+03:30",
    files: [{ id: 8, name: "karun.jpg", size: 1900000, kind: "image" }],
  },
];

/* ------------------------------ اخبار و اطلاعیه‌ها ------------------------------ */

export const NEWS: NewsItem[] = [
  {
    id: 1,
    title: "آغاز ثبت‌نام جشنواره ملی عکس خبری",
    slug: "photo-festival-open",
    summary: "ثبت‌نام جشنواره ملی عکس خبری از امروز آغاز شد و تا پایان اسفند ادامه دارد.",
    body: "ثبت‌نام جشنواره ملی عکس خبری از امروز آغاز شد.\n\nعکاسان خبری می‌توانند آثار خود را در دو بخش عکس تکی و گزارش تصویری ثبت کنند.\n\nمهلت ارسال آثار تا پایان اسفندماه است و داوری به‌صورت کور انجام می‌شود.",
    status: "published",
    publishedAt: "2025-09-01T09:00:00+03:30",
    featured: true,
  },
  {
    id: 2,
    title: "نتایج داوری جشنواره یادداشت و گزارش‌نویسی اعلام شد",
    slug: "writing-results",
    summary: "برگزیدگان جشنواره یادداشت و گزارش‌نویسی پس از داوری کور معرفی شدند.",
    body: "برگزیدگان جشنواره یادداشت و گزارش‌نویسی پس از داوری کور معرفی شدند.\n\nمراسم اختتامیه در هفته آینده برگزار می‌شود و آثار برگزیده در رسانه‌های همکار منتشر خواهند شد.",
    status: "published",
    publishedAt: "2025-07-10T09:00:00+03:30",
    featured: true,
  },
  {
    id: 3,
    title: "کارگاه آنلاین داوری آثار رسانه‌ای",
    slug: "judging-workshop",
    summary: "کارگاه آنلاین آشنایی با معیارهای داوری آثار رسانه‌ای برگزار می‌شود.",
    body: "کارگاه آنلاین آشنایی با معیارهای داوری آثار رسانه‌ای با حضور داوران جشنواره برگزار می‌شود.\n\nشرکت در کارگاه برای همه علاقه‌مندان آزاد است.",
    status: "published",
    publishedAt: "2025-11-15T09:00:00+03:30",
    featured: false,
  },
  {
    id: 4,
    title: "پیش‌نویس خبر (نمایشی)",
    slug: "draft-news",
    summary: "این خبر هنوز منتشر نشده است.",
    body: "متن پیش‌نویس خبر نمایشی.",
    status: "draft",
    publishedAt: "2025-12-01T09:00:00+03:30",
    featured: false,
  },
];

export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: 1,
    title: "مهلت ارسال آثار جشنواره عکس خبری تا پایان اسفند",
    body: "مهلت ارسال آثار جشنواره ملی عکس خبری تا پایان اسفندماه تمدید شد. شرکت‌کنندگان می‌توانند آثار خود را از بخش «آثار من» ثبت کنند.",
    linkUrl: "/festivals/photo-festival",
    showInTicker: true,
    isActive: true,
    priority: 10,
    createdAt: "2025-12-20T09:00:00+03:30",
  },
  {
    id: 2,
    title: "کارگاه داوری آثار رسانه‌ای برگزار می‌شود",
    body: "کارگاه آنلاین آشنایی با معیارهای داوری آثار رسانه‌ای در هفته آینده برگزار می‌شود.",
    linkUrl: "/news/judging-workshop",
    showInTicker: true,
    isActive: true,
    priority: 5,
    createdAt: "2025-11-15T09:00:00+03:30",
  },
  {
    id: 3,
    title: "اطلاعیه قدیمی (غیرفعال)",
    body: "این اطلاعیه دیگر فعال نیست و نمایش داده نمی‌شود.",
    linkUrl: null,
    showInTicker: false,
    isActive: false,
    priority: 1,
    createdAt: "2025-05-01T09:00:00+03:30",
  },
];

export const SITE_PAGES: SitePage[] = [
  {
    id: 1,
    slug: "about",
    title: "درباره ما",
    body: "رسانه ۱۲ سامانه‌ای برای برگزاری جشنواره‌ها و فراخوان‌های رسانه‌ای است.\n\nهدف ما ایجاد بستری شفاف برای ثبت آثار، داوری کور و انتشار برگزیدگان است.\n\nاین صفحه در نسخه نمایشی با داده ساختگی نمایش داده می‌شود.",
    isPublished: true,
    showInMenu: true,
    sortOrder: 1,
  },
  {
    id: 2,
    slug: "rules",
    title: "قوانین شرکت",
    body: "شرکت‌کنندگان موظف‌اند آثار خود را طبق قوانین هر جشنواره ثبت کنند.\n\nداوری به‌صورت کور انجام می‌شود و نام صاحب اثر پنهان می‌ماند.\n\nآثار برگزیده پس از تأیید نهایی منتشر می‌شوند.",
    isPublished: true,
    showInMenu: true,
    sortOrder: 2,
  },
  {
    id: 3,
    slug: "contact",
    title: "تماس با ما",
    body: "برای ارتباط با دبیرخانه جشنواره‌ها از راه‌های زیر استفاده کنید:\n\nایمیل: info@example.com\nتلفن: ۰۲۱-۹۱۰۰۱۲۳۴\nنشانی: تهران، خیابان انقلاب، پلاک ۱۲",
    isPublished: true,
    showInMenu: true,
    sortOrder: 3,
  },
  {
    id: 4,
    slug: "hidden",
    title: "صفحه پنهان (نمایشی)",
    body: "این صفحه در منو نمایش داده نمی‌شود.",
    isPublished: true,
    showInMenu: false,
    sortOrder: 4,
  },
];

/* ------------------------------ ارجاع‌های داوری ------------------------------ */

export const ASSIGNMENTS: Assignment[] = [
  {
    id: 1,
    submissionId: 105,
    submissionTitle: "متروی شلوغ",
    festival: "جشنواره ملی عکس خبری",
    status: "assigned",
    dueAt: "2027-01-15T23:59:00+03:30",
    score: null,
    criteria: CRITERIA.filter((c) => c.festivalId === 1),
    scores: {},
    comment: "",
    feedback: "",
    locked: false,
  },
  {
    id: 2,
    submissionId: 106,
    submissionTitle: "خانه‌های گلی",
    festival: "جشنواره فیلم کوتاه مستند",
    status: "completed",
    dueAt: "2025-12-01T23:59:00+03:30",
    score: 76.25,
    criteria: CRITERIA.filter((c) => c.festivalId === 2),
    scores: { 4: 15, 5: 14 },
    comment: "روایت خوب، اما کیفیت صدا می‌تواند بهتر باشد.",
    feedback: "روایت اثر قوی است؛ روی کیفیت صدا کار کنید.",
    locked: true,
  },
];

/* ------------------------------ ذخیره‌سازی در حافظه (نمایشی) ------------------------------ */

type Store = {
  submissions: Submission[];
  news: NewsItem[];
  announcements: Announcement[];
  festivals: Festival[];
  pages: SitePage[];
  users: DemoUser[];
  nextId: number;
};

const globalStore = globalThis as unknown as { __resane12DemoStore?: Store };

function freshStore(): Store {
  return {
    submissions: JSON.parse(JSON.stringify(SUBMISSIONS)) as Submission[],
    news: JSON.parse(JSON.stringify(NEWS)) as NewsItem[],
    announcements: JSON.parse(JSON.stringify(ANNOUNCEMENTS)) as Announcement[],
    festivals: JSON.parse(JSON.stringify(FESTIVALS)) as Festival[],
    pages: JSON.parse(JSON.stringify(SITE_PAGES)) as SitePage[],
    users: JSON.parse(JSON.stringify(DEMO_USERS)) as DemoUser[],
    nextId: 1000,
  };
}

export function store(): Store {
  if (!globalStore.__resane12DemoStore) {
    globalStore.__resane12DemoStore = freshStore();
  }
  return globalStore.__resane12DemoStore;
}

/** فقط برای تست/بازنشانی — در رابط کاربری استفاده نمی‌شود. */
export function resetStore() {
  globalStore.__resane12DemoStore = freshStore();
}

/* ------------------------------ احراز هویت نمایشی ------------------------------ */

const COOKIE = "resane12_demo_session";

function toSessionUser(u: DemoUser): SessionUser {
  return {
    id: u.id,
    mobile: u.mobile,
    fullName: u.fullName,
    roles: u.roles,
    roleNames: u.roles.map((r) => ROLES[r].name),
    permissions: [...permissionsFor(u.roles)],
    province: u.province,
    county: u.county,
  };
}

type DemoSession = { userId: number; expiresAt: number };
const globalSessions = globalThis as unknown as { __resane12DemoSessions?: Map<string, DemoSession> };

function sessions(): Map<string, DemoSession> {
  if (!globalSessions.__resane12DemoSessions) {
    globalSessions.__resane12DemoSessions = new Map();
  }
  return globalSessions.__resane12DemoSessions;
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const sessionId = jar.get(COOKIE)?.value;
  if (!sessionId) return null;
  const session = sessions().get(sessionId);
  if (!session || session.expiresAt < Date.now()) {
    sessions().delete(sessionId);
    return null;
  }
  const u = store().users.find((x) => x.id === session.userId && x.active);
  return u ? toSessionUser(u) : null;
}

export async function loginUser(mobile: string, password: string): Promise<SessionUser | null> {
  const u = store().users.find((x) => x.mobile === mobile && x.password === password && x.active);
  if (!u) return null;
  const sessionId = randomUUID();
  sessions().set(sessionId, { userId: u.id, expiresAt: Date.now() + 60 * 60 * 12 * 1000 });
  const jar = await cookies();
  jar.set(COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: false, // Demo محلی/آزمایشی؛ برای انتشار واقعی باید امن‌سازی انجام شود.
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return toSessionUser(u);
}

export async function logoutUser() {
  const jar = await cookies();
  const sessionId = jar.get(COOKIE)?.value;
  if (sessionId) sessions().delete(sessionId);
  jar.delete(COOKIE);
}

export function hasPermission(user: SessionUser | null, perm: Permission): boolean {
  return !!user && user.permissions.includes(perm);
}

/* ------------------------------ جستجوگرها ------------------------------ */

export function festivalBySlug(slug: string): Festival | undefined {
  return store().festivals.find((f) => f.slug === slug);
}

export function categoriesOf(festivalId: number): Category[] {
  return CATEGORIES.filter((c) => c.festivalId === festivalId);
}

export function criteriaOf(festivalId: number): Criterion[] {
  return CRITERIA.filter((c) => c.festivalId === festivalId);
}

export function newsBySlug(slug: string): NewsItem | undefined {
  return store().news.find((n) => n.slug === slug);
}

export function pageBySlug(slug: string): SitePage | undefined {
  return store().pages.find((p) => p.slug === slug && p.isPublished);
}

export function publishedNews(): NewsItem[] {
  return store()
    .news.filter((n) => n.status === "published")
    .sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
}

export function activeAnnouncements(): Announcement[] {
  return store()
    .announcements.filter((a) => a.isActive)
    .sort((a, b) => b.priority - a.priority);
}

export function tickerItems(): string[] {
  return activeAnnouncements()
    .filter((a) => a.showInTicker)
    .map((a) => a.title);
}

export function publishedFestivals(): Festival[] {
  return store()
    .festivals.filter((f) => f.status !== "draft")
    .sort((a, b) => +new Date(b.submissionEnd) - +new Date(a.submissionEnd));
}

export function userSubmissions(userId: number): Submission[] {
  return store()
    .submissions.filter((s) => s.userId === userId)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

export function submissionById(id: number): Submission | undefined {
  return store().submissions.find((s) => s.id === id);
}

export function festivalTitle(id: number): string {
  return store().festivals.find((f) => f.id === id)?.title ?? "—";
}

export function categoryTitle(id: number): string {
  return CATEGORIES.find((c) => c.id === id)?.title ?? "—";
}

export function userName(id: number): string {
  return store().users.find((u) => u.id === id)?.fullName ?? "—";
}

/* ------------------------------ آمار پنل مدیریت ------------------------------ */

export function adminStats() {
  const s = store();
  const byStatus: Record<string, number> = {};
  for (const sub of s.submissions) byStatus[sub.status] = (byStatus[sub.status] ?? 0) + 1;
  const byProvince: Record<string, number> = {};
  for (const sub of s.submissions) byProvince[sub.province] = (byProvince[sub.province] ?? 0) + 1;
  return {
    users: s.users.length,
    submissions: s.submissions.length,
    pending: s.submissions.filter((x) => x.status === "submitted" || x.status === "under_review").length,
    festivals: s.festivals.length,
    news: s.news.filter((n) => n.status === "published").length,
    byStatus,
    byProvince,
  };
}
