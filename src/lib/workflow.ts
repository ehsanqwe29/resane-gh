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
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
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

export type ActorKind = "owner" | "staff";

const TRANSITIONS: Record<ActorKind, Partial<Record<Status, Status[]>>> = {
  owner: {
    draft: ["submitted", "withdrawn"],
    needs_revision: ["submitted", "withdrawn"],
    submitted: ["withdrawn"],
  },
  staff: {
    submitted: ["under_review", "needs_revision", "approved", "rejected"],
    under_review: ["needs_revision", "approved", "rejected"],
    approved: ["in_judging", "rejected", "under_review"],
    in_judging: ["judged", "approved", "rejected"],
    judged: ["awarded", "rejected", "in_judging"],
    awarded: ["judged"],
    rejected: ["under_review"],
  },
};

export function allowedTransitions(from: string, actor: ActorKind): Status[] {
  return TRANSITIONS[actor][from as Status] ?? [];
}

export function canTransition(from: string, to: string, actor: ActorKind): boolean {
  return allowedTransitions(from, actor).includes(to as Status);
}

export const OWNER_EDITABLE: string[] = ["draft", "needs_revision"];
