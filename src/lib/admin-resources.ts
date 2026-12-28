import { and, asc, count, desc, eq, ilike, type SQL } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import { z } from "zod";
import { db } from "@/db";
import {
  announcements,
  counties,
  evaluationCriteria,
  evaluationScores,
  featuredNews,
  festivalCategories,
  festivals,
  mediaFiles,
  news,
  provinces,
  sitePages,
  submissions,
  users,
} from "@/db/schema";
import { HttpError } from "./errors";
import { isSafeUrl } from "./normalize";
import type { Permission } from "./rbac";
import { date, id, longText, optionalDate, shortText, slug } from "./validators";

type Data = Record<string, unknown>;
type Resource = {
  table: PgTable & { id: AnyPgColumn };
  permission: Permission;
  schema: z.ZodObject;
  search: AnyPgColumn;
  order: SQL[];
  /** Cross-field validation run against the merged (existing + patch) row. */
  check?: (row: Data, rowId: number | null) => Promise<void> | void;
};

const bool = z.boolean();
const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max);

async function publicImage(row: Data, key: string) {
  const value = row[key] as string | null | undefined;
  if (!value) return;
  const [m] = await db.select().from(mediaFiles).where(eq(mediaFiles.id, value));
  // Prevents publishing a private submission file through a content field.
  if (!m || m.visibility !== "public" || m.kind !== "image") throw new HttpError(400, "تصویر انتخابی معتبر نیست");
}

function window(row: Data, from: string, to: string) {
  if (row[from] && row[to] && (row[to] as Date) <= (row[from] as Date)) {
    throw new HttpError(400, "زمان پایان باید بعد از زمان شروع باشد");
  }
}

export const RESOURCES: Record<string, Resource> = {
  festivals: {
    table: festivals,
    permission: "festival.manage",
    search: festivals.title,
    order: [desc(festivals.id)],
    schema: z.object({
      title: shortText(150),
      slug,
      summary: longText(500),
      description: longText(),
      status: z.enum(["draft", "published", "closed", "archived"]),
      submissionStart: date,
      submissionEnd: date,
      blindJudging: bool,
      coverMediaId: z.uuid().nullable().optional(),
    }),
    check: async (row) => {
      window(row, "submissionStart", "submissionEnd");
      await publicImage(row, "coverMediaId");
    },
  },
  categories: {
    table: festivalCategories,
    permission: "festival.manage",
    search: festivalCategories.title,
    order: [desc(festivalCategories.festivalId), asc(festivalCategories.id)],
    schema: z.object({
      festivalId: id,
      title: shortText(100),
      description: longText(1000),
      allowedKinds: z
        .string()
        .regex(/^(image|video|audio|document)(,(image|video|audio|document))*$/, "از image,video,audio,document استفاده کنید"),
      maxFiles: int(1, 50),
    }),
    check: async (row, rowId) => {
      if (rowId === null) return;
      const used = await db.select().from(submissions).where(eq(submissions.categoryId, rowId)).limit(1);
      if (used.length && used[0].festivalId !== row.festivalId) {
        throw new HttpError(409, "این بخش اثر دارد و قابل انتقال به جشنواره دیگر نیست");
      }
    },
  },
  criteria: {
    table: evaluationCriteria,
    permission: "festival.manage",
    search: evaluationCriteria.title,
    order: [desc(evaluationCriteria.festivalId), asc(evaluationCriteria.sortOrder)],
    schema: z.object({
      festivalId: id,
      title: shortText(100),
      description: longText(1000),
      maxScore: int(1, 1000),
      weight: int(1, 100),
      sortOrder: int(0, 1000),
    }),
    check: async (row, rowId) => {
      if (rowId === null) return;
      const [{ n }] = await db.select({ n: count() }).from(evaluationScores).where(eq(evaluationScores.criterionId, rowId));
      const [old] = await db.select().from(evaluationCriteria).where(eq(evaluationCriteria.id, rowId));
      if (n && (old.maxScore !== row.maxScore || old.weight !== row.weight || old.festivalId !== row.festivalId)) {
        throw new HttpError(409, "برای این معیار امتیاز ثبت شده؛ سقف، وزن و جشنواره قابل تغییر نیست");
      }
    },
  },
  news: {
    table: news,
    permission: "content.manage",
    search: news.title,
    order: [desc(news.publishedAt)],
    schema: z.object({
      title: shortText(200),
      slug,
      summary: longText(500),
      body: longText(),
      imageMediaId: z.uuid().nullable().optional(),
      status: z.enum(["draft", "published"]),
      publishedAt: date.optional(),
    }),
    check: (row) => publicImage(row, "imageMediaId"),
  },
  featured: {
    table: featuredNews,
    permission: "content.manage",
    search: featuredNews.id as AnyPgColumn,
    order: [asc(featuredNews.sortOrder), asc(featuredNews.id)],
    schema: z.object({
      newsId: id,
      sortOrder: int(0, 1000),
      isActive: bool,
      startsAt: optionalDate,
      endsAt: optionalDate,
    }),
    check: (row) => window(row, "startsAt", "endsAt"),
  },
  announcements: {
    table: announcements,
    permission: "content.manage",
    search: announcements.title,
    order: [desc(announcements.priority), desc(announcements.id)],
    schema: z.object({
      title: shortText(200),
      body: longText(5000),
      linkUrl: z.string().trim().max(500).refine(isSafeUrl, "نشانی باید با / یا https:// شروع شود").nullable().optional(),
      showInTicker: bool,
      isActive: bool,
      priority: int(0, 100),
      startsAt: optionalDate,
      endsAt: optionalDate,
    }),
    check: (row) => window(row, "startsAt", "endsAt"),
  },
  pages: {
    table: sitePages,
    permission: "content.manage",
    search: sitePages.title,
    order: [asc(sitePages.sortOrder), asc(sitePages.id)],
    schema: z.object({
      slug,
      title: shortText(150),
      body: longText(50000),
      isPublished: bool,
      showInMenu: bool,
      sortOrder: int(0, 1000),
    }),
  },
  provinces: {
    table: provinces,
    permission: "location.manage",
    search: provinces.name,
    order: [asc(provinces.name)],
    schema: z.object({ name: shortText(60) }),
  },
  counties: {
    table: counties,
    permission: "location.manage",
    search: counties.name,
    order: [asc(counties.provinceId), asc(counties.name)],
    schema: z.object({ provinceId: id, name: shortText(60) }),
    check: async (row, rowId) => {
      if (rowId === null) return;
      const [old] = await db.select().from(counties).where(eq(counties.id, rowId));
      if (old.provinceId === row.provinceId) return;
      const inWork = await db.select().from(submissions).where(eq(submissions.countyId, rowId)).limit(1);
      const inUser = await db.select({ id: users.id }).from(users).where(eq(users.countyId, rowId)).limit(1);
      if (inWork.length || inUser.length) throw new HttpError(409, "این شهرستان در حال استفاده است و قابل انتقال نیست");
    },
  },
};

export function getResource(name: string): Resource {
  if (!Object.prototype.hasOwnProperty.call(RESOURCES, name)) throw new HttpError(404, "مورد درخواستی پیدا نشد");
  return RESOURCES[name];
}

export const PAGE_SIZE = 25;

export async function listResource(name: string, q: string, page: number) {
  const r = getResource(name);
  const where = q && r.search.dataType === "string" ? ilike(r.search, `%${q.replace(/[%_\\]/g, "\\$&")}%`) : undefined;
  const items = await db
    .select()
    .from(r.table as PgTable)
    .where(and(where))
    .orderBy(...r.order)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  const [{ n }] = await db.select({ n: count() }).from(r.table as PgTable).where(where);
  return { items: items as Data[], total: n };
}
