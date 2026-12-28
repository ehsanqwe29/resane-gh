import { DataTable } from "@/components/data-table";
import { RoleEditor } from "@/components/role-editor";
import { Empty, Pager, PageTitle } from "@/components/ui";
import { UserCreate } from "@/components/user-create";
import { requirePage } from "@/lib/auth";
import { canModifyUser, ROLE_KEYS, ROLES, type RoleKey } from "@/lib/rbac";
import { listUsers } from "@/lib/users";

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const me = await requirePage("user.manage");
  const query = await searchParams;
  const page = Math.max(Number(query.page) || 1, 1);
  const { items, total } = await listUsers(query.q ?? "", page);
  const assignable = ROLE_KEYS.filter((k) => canModifyUser(me.roles, [], [k])).map((k) => ({ key: k, name: ROLES[k].name }));
  return (
    <div className="space-y-5">
      <PageTitle title="کاربران و نقش‌ها">
        <form className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row" role="search">
          <input name="q" defaultValue={query.q} placeholder="نام یا موبایل" aria-label="جستجو" className="input sm:max-w-44" />
          <button className="btn-ghost">بگرد</button>
        </form>
      </PageTitle>
      <details className="card">
        <summary className="cursor-pointer font-semibold">+ ایجاد کاربر</summary>
        <div className="mt-4"><UserCreate roles={assignable} /></div>
      </details>
      <DataTable
        columns={[
          { key: "fullName", label: "نام", primary: true },
          { key: "mobile", label: "موبایل", render: (row) => <span dir="ltr" className="block text-left">{row.mobile}</span> },
          { key: "rolesText", label: "نقش‌ها", render: (row) => row.rolesText },
          { key: "status", label: "وضعیت", render: (row) => row.status },
        ]}
        rows={items.map((u) => ({
          id: u.id,
          fullName: u.fullName,
          mobile: u.mobile,
          rolesText: u.roles.map((r) => ROLES[r as RoleKey]?.name).join("، ") || "—",
          status: u.isActive ? "فعال" : "غیرفعال",
          editable: u.id !== me.id && canModifyUser(me.roles, u.roles),
          user: u,
        }))}
        empty={<Empty className="py-8 text-center text-sm text-ink/50">کاربری پیدا نشد.</Empty>}
        actions={(row) =>
          row.editable ? (
            <RoleEditor userId={row.user.id} current={row.user.roles} options={assignable} isActive={row.user.isActive} />
          ) : (
            <span className="text-sm text-ink/50">—</span>
          )
        }
      />
      <Pager page={page} total={total} size={25} query={query.q ? { q: query.q } : undefined} />
    </div>
  );
}
