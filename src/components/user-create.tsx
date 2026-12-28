"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "./api-client";
import { Fields, type Values } from "./forms";

const EMPTY = { fullName: "", mobile: "", password: "", role: "" };

export function UserCreate({ roles }: { roles: { key: string; name: string }[] }) {
  const router = useRouter();
  const [values, set] = useState<Values>(EMPTY);
  const [msg, setMsg] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const { role, ...rest } = values;
      await api("/api/admin/users", "POST", { ...rest, roles: [role] });
      set(EMPTY);
      setMsg("کاربر ایجاد شد");
      router.refresh();
    } catch (err) {
      setMsg((err as Error).message);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <Fields
        values={values}
        set={set}
        fields={[
          { name: "fullName", label: "نام" },
          { name: "mobile", label: "موبایل", type: "tel" },
          { name: "password", label: "گذرواژه", type: "password" },
          { name: "role", label: "نقش", type: "select", options: roles.map((r) => ({ value: r.key, label: r.name })) },
        ]}
      />
      {msg && <p role="status" className="text-sm">{msg}</p>}
      <button className="btn">ایجاد</button>
    </form>
  );
}
