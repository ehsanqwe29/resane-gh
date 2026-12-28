/** Single source of truth for roles and permissions. Seeded into the database at bootstrap. */
export const PERMISSIONS = {
  "admin.access": "ورود به پنل مدیریت",
  "content.manage": "مدیریت محتوا",
  "festival.manage": "مدیریت جشنواره‌ها",
  "location.manage": "مدیریت استان و شهرستان",
  "submission.review": "بررسی آثار",
  "judge.manage": "مدیریت داوران و ارجاع",
  "user.manage": "مدیریت کاربران",
  "role.manage_admins": "تعیین مدیران",
  "settings.manage": "تنظیمات سامانه",
  "audit.view": "مشاهده گزارش رخدادها",
  "submission.create": "ارسال اثر",
  "evaluation.submit": "ثبت داوری",
} as const;

export type Permission = keyof typeof PERMISSIONS;

const ALL = Object.keys(PERMISSIONS) as Permission[];

export const ROLES = {
  superadmin: { name: "مدیر ارشد", permissions: ALL },
  admin: {
    name: "مدیر",
    permissions: ALL.filter((p) => p !== "role.manage_admins" && p !== "evaluation.submit"),
  },
  editor: { name: "سردبیر محتوا", permissions: ["admin.access", "content.manage"] },
  secretary: { name: "دبیرخانه", permissions: ["admin.access", "submission.review", "judge.manage"] },
  judge: { name: "داور", permissions: ["evaluation.submit"] },
  participant: { name: "شرکت‌کننده", permissions: ["submission.create"] },
} satisfies Record<string, { name: string; permissions: Permission[] }>;

export type RoleKey = keyof typeof ROLES;
export const ROLE_KEYS = Object.keys(ROLES) as RoleKey[];
export const PRIVILEGED_ROLES: RoleKey[] = ["superadmin", "admin"];

export function permissionsFor(roleKeys: readonly string[]): Set<Permission> {
  const out = new Set<Permission>();
  for (const key of roleKeys) {
    const role = ROLES[key as RoleKey];
    if (role) for (const p of role.permissions) out.add(p as Permission);
  }
  return out;
}

/** May `actor` change a user currently holding `currentRoles` so that they hold `nextRoles`? */
export function canModifyUser(
  actorRoles: readonly string[],
  currentRoles: readonly string[],
  nextRoles: readonly string[] = currentRoles,
): boolean {
  const perms = permissionsFor(actorRoles);
  if (!perms.has("user.manage")) return false;
  if (perms.has("role.manage_admins")) return true;
  return ![...currentRoles, ...nextRoles].some((r) => PRIVILEGED_ROLES.includes(r as RoleKey));
}
