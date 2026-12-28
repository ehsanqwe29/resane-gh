"use client";

import { useState } from "react";
import { ActionButton, ApiForm, type Field, type Values } from "./forms";

function cell(field: Field, value: unknown) {
  if (field.type === "checkbox") return value ? "بله" : "خیر";
  if (value === null || value === undefined || value === "") return "—";
  if (field.options) return field.options.find((o) => String(o.value) === String(value))?.label ?? String(value);
  if (field.type === "datetime") {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" }).format(
      new Date(value as string),
    );
  }
  return String(value).slice(0, 60);
}

export function ResourceManager({
  resource,
  fields,
  columns,
  items,
}: {
  resource: string;
  fields: Field[];
  columns: string[];
  items: (Values & { id: number })[];
}) {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const cols = columns.map((c) => fields.find((f) => f.name === c)!);
  const row = typeof editing === "number" ? items.find((i) => i.id === editing) : undefined;
  return (
    <div className="space-y-4">
      {editing === null ? (
        <button className="btn-accent" onClick={() => setEditing("new")}>+ افزودن مورد جدید</button>
      ) : (
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">{editing === "new" ? "افزودن" : "ویرایش"}</h2>
            <button className="btn-ghost" onClick={() => setEditing(null)}>بستن</button>
          </div>
          <ApiForm
            key={String(editing)}
            fields={fields}
            row={row}
            endpoint={editing === "new" ? `/api/admin/${resource}` : `/api/admin/${resource}/${editing}`}
            method={editing === "new" ? "POST" : "PATCH"}
            submitLabel="ذخیره"
            reset={editing === "new"}
          />
        </div>
      )}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {cols.map((c) => <th key={c.name}>{c.label}</th>)}
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                {cols.map((c) => <td key={c.name}>{cell(c, item[c.name])}</td>)}
                <td>
                  <div className="flex gap-2">
                    <button className="btn-ghost" onClick={() => { setEditing(item.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>ویرایش</button>
                    <ActionButton endpoint={`/api/admin/${resource}/${item.id}`} method="DELETE" confirm>حذف</ActionButton>
                  </div>
                </td>
              </tr>
            ))}
            {!items.length && (
              <tr><td colSpan={cols.length + 1} className="py-8 text-center text-ink/50">موردی ثبت نشده است.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
