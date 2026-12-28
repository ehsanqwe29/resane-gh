"use client";

import { useState } from "react";
import { ActionButton, ApiForm, type Field, type Values } from "./forms";
import { DataTable, type Column } from "./data-table";
import { Empty } from "./ui";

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
  const tableColumns: Column<Values & { id: number }>[] = cols.map((c, index) => ({
    key: c.name,
    label: c.label,
    primary: index === 0,
    render: (item) => cell(c, item[c.name]),
  }));
  return (
    <div className="space-y-4">
      {editing === null ? (
        <button className="btn-accent w-full sm:w-auto" onClick={() => setEditing("new")}>+ افزودن مورد جدید</button>
      ) : (
        <div className="card">
          <div className="mb-4 flex items-center justify-between gap-2">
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
      <DataTable
        columns={tableColumns}
        rows={items}
        empty={<Empty>موردی ثبت نشده است.</Empty>}
        actions={(item) => (
          <>
            <button
              className="btn-ghost"
              onClick={() => {
                setEditing(item.id);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              ویرایش
            </button>
            <ActionButton endpoint={`/api/admin/${resource}/${item.id}`} method="DELETE" confirm>حذف</ActionButton>
          </>
        )}
      />
    </div>
  );
}
