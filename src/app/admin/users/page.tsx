import { RoleEditor } from "@/components/role-editor";
import { Pager, PageTitle } from "@/components/ui";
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
        <form className="flex gap-2" role="search">
          <input name="q" defaultValue={query.q} placeholder="نام یا موبایل" aria-label="جستجو" className="input w-44" />
          <button className="btn-ghost">بگرد</button>
        </form>
      </PageTitle>
      <details className="card">
        <summary className="cursor-pointer font-semibold">+ ایجاد کاربر</summary>
        <div className="mt-4"><UserCreate roles={assignable} /></div>
      </details>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>نام</th><th>موبایل</th><th>نقش‌ها</th><th>وضعیت</th><th>عملیات</th></tr></thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id}>
                <td>{u.fullName}</td>
                <td dir="ltr">{u.mobile}</td>
                <td>{u.roles.map((r) => ROLES[r as RoleKey]?.name).join("، ") || "—"}</td>
                <td>{u.isActive ? "فعال" : "غیرفعال"}</td>
                <td>
                  {u.id !== me.id && canModifyUser(me.roles, u.roles) ? (
                    <RoleEditor userId={u.id} current={u.roles} options={assignable} isActive={u.isActive} />
                  ) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} total={total} size={25} query={query.q ? { q: query.q } : undefined} />
    </div>
  );
}
