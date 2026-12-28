"use client";

import { useState } from "react";
import { ActionButton } from "./forms";

export function RoleEditor({
  userId,
  current,
  options,
  isActive,
}: {
  userId: number;
  current: string[];
  options: { key: string; name: string }[];
  isActive: boolean;
}) {
  const [selected, setSelected] = useState(current);
  const [password, setPassword] = useState("");
  return (
    <details>
      <summary className="cursor-pointer text-sm font-semibold text-teal min-h-11 content-center">مدیریت</summary>
      <div className="mt-2 space-y-3">
        <div className="flex flex-wrap gap-3">
          {options.map((o) => (
            <label key={o.key} className="flex items-center gap-1.5 text-xs sm:text-sm">
              <input type="checkbox" checked={selected.includes(o.key)}
                onChange={(e) => setSelected(e.target.checked ? [...selected, o.key] : selected.filter((k) => k !== o.key))} />
              {o.name}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton endpoint={`/api/admin/users/${userId}`} method="PATCH" body={{ roles: selected }}>ذخیره نقش‌ها</ActionButton>
          <ActionButton endpoint={`/api/admin/users/${userId}`} method="PATCH" body={{ isActive: !isActive }} confirm>
            {isActive ? "غیرفعال کردن" : "فعال کردن"}
          </ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="password" dir="ltr" autoComplete="new-password" className="input w-full sm:max-w-52" placeholder="گذرواژه جدید"
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <ActionButton endpoint={`/api/admin/users/${userId}`} method="PATCH" body={{ password }} confirm>بازنشانی گذرواژه</ActionButton>
        </div>
      </div>
    </details>
  );
}
