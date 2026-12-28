import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const id = () => integer("id").primaryKey().generatedAlwaysAsIdentity();
const ts = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => ts("created_at").notNull().defaultNow();
const updatedAt = () =>
  ts("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const provinces = pgTable("provinces", {
  id: id(),
  name: text("name").notNull().unique(),
});

export const counties = pgTable(
  "counties",
  {
    id: id(),
    provinceId: integer("province_id")
      .notNull()
      .references(() => provinces.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
  },
  (t) => [uniqueIndex("counties_province_name_uq").on(t.provinceId, t.name)],
);

export const users = pgTable(
  "users",
  {
    id: id(),
    mobile: text("mobile").notNull().unique(),
    fullName: text("full_name").notNull(),
    passwordHash: text("password_hash"),
    phoneVerified: boolean("phone_verified").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    provinceId: integer("province_id").references(() => provinces.id),
    countyId: integer("county_id").references(() => counties.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("users_province_idx").on(t.provinceId)],
);

export const roles = pgTable("roles", {
  id: id(),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
});

export const permissions = pgTable("permissions", {
  id: id(),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
});

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: integer("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
    permissionId: integer("permission_id").notNull().references(() => permissions.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.roleId, t.permissionId] })],
);

export const userRoles = pgTable(
  "user_roles",
  {
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    roleId: integer("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.roleId] }), index("user_roles_role_idx").on(t.roleId)],
);

export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: ts("expires_at").notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)],
);

export const otpRequests = pgTable(
  "otp_requests",
  {
    id: id(),
    mobile: text("mobile").notNull(),
    purpose: text("purpose").notNull(),
    codeHash: text("code_hash").notNull(),
    status: text("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    expiresAt: ts("expires_at").notNull(),
    consumedAt: ts("consumed_at"),
    ip: text("ip"),
    createdAt: createdAt(),
  },
  (t) => [
    index("otp_mobile_idx").on(t.mobile, t.purpose, t.createdAt),
    check("otp_purpose_ck", sql`${t.purpose} in ('register','login','reset')`),
  ],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  windowStart: ts("window_start").notNull(),
});

export const festivals = pgTable(
  "festivals",
  {
    id: id(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    summary: text("summary").notNull().default(""),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("draft"),
    submissionStart: ts("submission_start").notNull(),
    submissionEnd: ts("submission_end").notNull(),
    blindJudging: boolean("blind_judging").notNull().default(true),
    coverMediaId: uuid("cover_media_id"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("festivals_status_idx").on(t.status, t.submissionEnd),
    check("festivals_status_ck", sql`${t.status} in ('draft','published','closed','archived')`),
    check("festivals_window_ck", sql`${t.submissionEnd} > ${t.submissionStart}`),
  ],
);

export const festivalCategories = pgTable(
  "festival_categories",
  {
    id: id(),
    festivalId: integer("festival_id").notNull().references(() => festivals.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    allowedKinds: text("allowed_kinds").notNull().default("image,video,audio,document"),
    maxFiles: integer("max_files").notNull().default(5),
  },
  (t) => [
    uniqueIndex("categories_festival_title_uq").on(t.festivalId, t.title),
    check("categories_max_files_ck", sql`${t.maxFiles} between 1 and 50`),
  ],
);

export const evaluationCriteria = pgTable(
  "evaluation_criteria",
  {
    id: id(),
    festivalId: integer("festival_id").notNull().references(() => festivals.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    maxScore: integer("max_score").notNull().default(20),
    weight: integer("weight").notNull().default(1),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    index("criteria_festival_idx").on(t.festivalId),
    check("criteria_values_ck", sql`${t.maxScore} > 0 and ${t.weight} > 0`),
  ],
);

export const submissions = pgTable(
  "submissions",
  {
    id: id(),
    userId: integer("user_id").notNull().references(() => users.id),
    festivalId: integer("festival_id").notNull().references(() => festivals.id),
    categoryId: integer("category_id").notNull().references(() => festivalCategories.id),
    provinceId: integer("province_id").notNull().references(() => provinces.id),
    countyId: integer("county_id").notNull().references(() => counties.id),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    status: text("status").notNull().default("draft"),
    version: integer("version").notNull().default(1),
    finalScore: numeric("final_score", { precision: 5, scale: 2 }),
    submittedAt: ts("submitted_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("submissions_user_idx").on(t.userId),
    index("submissions_festival_status_idx").on(t.festivalId, t.status),
    index("submissions_province_idx").on(t.provinceId),
    check(
      "submissions_status_ck",
      sql`${t.status} in ('draft','submitted','under_review','needs_revision','approved','in_judging','judged','awarded','rejected','withdrawn')`,
    ),
  ],
);

export const submissionStatusHistory = pgTable(
  "submission_status_history",
  {
    id: id(),
    submissionId: integer("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    actorId: integer("actor_id").notNull().references(() => users.id),
    note: text("note").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("status_history_submission_idx").on(t.submissionId, t.createdAt)],
);

export const mediaFiles = pgTable(
  "media_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: integer("owner_id").notNull().references(() => users.id),
    submissionId: integer("submission_id").references(() => submissions.id, { onDelete: "cascade" }),
    visibility: text("visibility").notNull().default("private"),
    originalName: text("original_name").notNull(),
    storageKey: text("storage_key").notNull().unique(),
    mime: text("mime").notNull(),
    kind: text("kind").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    sha256: text("sha256").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("media_submission_idx").on(t.submissionId),
    index("media_owner_idx").on(t.ownerId),
    check("media_visibility_ck", sql`${t.visibility} in ('private','public')`),
    check("media_size_ck", sql`${t.sizeBytes} > 0`),
  ],
);

export const uploadSessions = pgTable(
  "upload_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    submissionId: integer("submission_id").references(() => submissions.id, { onDelete: "cascade" }),
    originalName: text("original_name").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    receivedBytes: bigint("received_bytes", { mode: "number" }).notNull().default(0),
    expiresAt: ts("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("uploads_user_idx").on(t.userId), index("uploads_expires_idx").on(t.expiresAt)],
);

export const judges = pgTable("judges", {
  id: id(),
  userId: integer("user_id").notNull().unique().references(() => users.id),
  expertise: text("expertise").notNull().default(""),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
});

export const judgeAssignments = pgTable(
  "judge_assignments",
  {
    id: id(),
    judgeId: integer("judge_id").notNull().references(() => judges.id),
    submissionId: integer("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("assigned"),
    recuseReason: text("recuse_reason"),
    assignedBy: integer("assigned_by").notNull().references(() => users.id),
    dueAt: ts("due_at"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("assignments_judge_submission_uq").on(t.judgeId, t.submissionId),
    index("assignments_submission_idx").on(t.submissionId),
    check("assignments_status_ck", sql`${t.status} in ('assigned','completed','recused')`),
  ],
);

export const evaluations = pgTable(
  "evaluations",
  {
    id: id(),
    assignmentId: integer("assignment_id").notNull().unique().references(() => judgeAssignments.id, { onDelete: "cascade" }),
    comment: text("comment").notNull().default(""),
    feedback: text("feedback").notNull().default(""),
    totalScore: numeric("total_score", { precision: 5, scale: 2 }),
    status: text("status").notNull().default("draft"),
    version: integer("version").notNull().default(1),
    submittedAt: ts("submitted_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check("evaluations_status_ck", sql`${t.status} in ('draft','submitted')`)],
);

export const evaluationScores = pgTable(
  "evaluation_scores",
  {
    evaluationId: integer("evaluation_id").notNull().references(() => evaluations.id, { onDelete: "cascade" }),
    criterionId: integer("criterion_id").notNull().references(() => evaluationCriteria.id, { onDelete: "restrict" }),
    score: numeric("score", { precision: 6, scale: 2 }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.evaluationId, t.criterionId] }), check("scores_nonneg_ck", sql`${t.score} >= 0`)],
);

export const evaluationHistory = pgTable(
  "evaluation_history",
  {
    id: id(),
    evaluationId: integer("evaluation_id").notNull().references(() => evaluations.id, { onDelete: "cascade" }),
    actorId: integer("actor_id").notNull().references(() => users.id),
    action: text("action").notNull(),
    snapshot: jsonb("snapshot").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("eval_history_idx").on(t.evaluationId, t.createdAt)],
);

export const news = pgTable(
  "news",
  {
    id: id(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    summary: text("summary").notNull().default(""),
    body: text("body").notNull().default(""),
    imageMediaId: uuid("image_media_id").references(() => mediaFiles.id, { onDelete: "set null" }),
    status: text("status").notNull().default("draft"),
    publishedAt: ts("published_at").notNull().defaultNow(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("news_published_idx").on(t.status, t.publishedAt),
    check("news_status_ck", sql`${t.status} in ('draft','published')`),
  ],
);

export const featuredNews = pgTable(
  "featured_news",
  {
    id: id(),
    newsId: integer("news_id").notNull().unique().references(() => news.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    startsAt: ts("starts_at"),
    endsAt: ts("ends_at"),
  },
  (t) => [index("featured_order_idx").on(t.isActive, t.sortOrder)],
);

export const announcements = pgTable(
  "announcements",
  {
    id: id(),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    linkUrl: text("link_url"),
    showInTicker: boolean("show_in_ticker").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    priority: integer("priority").notNull().default(0),
    startsAt: ts("starts_at"),
    endsAt: ts("ends_at"),
    createdAt: createdAt(),
  },
  (t) => [index("announcements_active_idx").on(t.isActive, t.priority)],
);

export const sitePages = pgTable("site_pages", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  isPublished: boolean("is_published").notNull().default(false),
  showInMenu: boolean("show_in_menu").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: updatedAt(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    actorId: integer("actor_id").references(() => users.id),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    metadata: jsonb("metadata"),
    ip: text("ip"),
    createdAt: createdAt(),
  },
  (t) => [
    index("audit_created_idx").on(t.createdAt),
    index("audit_actor_idx").on(t.actorId),
    index("audit_entity_idx").on(t.entityType, t.entityId),
  ],
);

export const systemSettings = pgTable("system_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedBy: integer("updated_by").references(() => users.id),
  updatedAt: updatedAt(),
});
