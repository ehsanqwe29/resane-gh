/**
 * نسخه نمایشی — همان ماشین وضعیت آثار نسخه اصلی.
 */

export const STATUSES = [
  "draft",
  "submitted",
  "under_review",
  "needs_revision",
  "approved",
  "in_judging",
  "judged",
  "awarded",
  "rejected",
  "withdrawn",
] as const;

export type SubmissionStatus = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<SubmissionStatus, string> = {
  draft: "پیش‌نویس",
  submitted: "ارسال‌شده",
  under_review: "در حال بررسی",
  needs_revision: "نیازمند اصلاح",
  approved: "تأیید اولیه",
  in_judging: "در حال داوری",
  judged: "داوری‌شده",
  awarded: "برگزیده",
  rejected: "ردشده",
  withdrawn: "انصراف",
};

export const ALLOWED_TRANSITIONS: Record<SubmissionStatus, SubmissionStatus[]> = {
  draft: ["submitted", "withdrawn"],
  submitted: ["under_review", "withdrawn"],
  under_review: ["needs_revision", "approved", "rejected"],
  needs_revision: ["submitted", "withdrawn"],
  approved: ["in_judging"],
  in_judging: ["judged"],
  judged: ["awarded", "rejected"],
  awarded: [],
  rejected: [],
  withdrawn: [],
};

/** وضعیت‌هایی که صاحب اثر می‌تواند خودش تغییر دهد */
export const OWNER_EDITABLE: SubmissionStatus[] = ["draft", "needs_revision"];
