import type { ReactNode } from "react";

export type Column<T> = {
  key: keyof T & string;
  label: string;
  primary?: boolean;
  className?: string;
  render?: (row: T) => ReactNode;
};

/**
 * A table on sm and larger screens; the same records as stacked cards on phones,
 * so admin lists never get squeezed into narrow columns.
 */
export function DataTable<T extends { id: number | string }>({
  columns,
  rows,
  actions,
  empty,
}: {
  columns: Column<T>[];
  rows: T[];
  actions?: (row: T) => ReactNode;
  empty?: ReactNode;
}) {
  if (!rows.length) return <>{empty}</>;
  return (
    <>
      <div className="table-wrap hidden sm:block">
        <table className="table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key}>{column.label}</th>
              ))}
              {actions && <th>عملیات</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {columns.map((column) => (
                  <td key={column.key} className={column.className}>
                    {column.render ? column.render(row) : String(row[column.key] ?? "—")}
                  </td>
                ))}
                {actions && (
                  <td>
                    <div className="flex flex-wrap gap-2">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid gap-3 sm:hidden">
        {rows.map((row) => (
          <li key={row.id} className="card space-y-2.5">
            {columns.map((column) => (
              <div key={column.key} className="flex items-start gap-3">
                <span className="w-20 shrink-0 pt-0.5 text-xs text-ink/50">{column.label}</span>
                <span className={`min-w-0 flex-1 break-words ${column.primary ? "text-sm font-bold" : "text-sm"}`}>
                  {column.render ? column.render(row) : String(row[column.key] ?? "—")}
                </span>
              </div>
            ))}
            {actions && <div className="flex flex-wrap gap-2 border-t border-ink/10 pt-3">{actions(row)}</div>}
          </li>
        ))}
      </ul>
    </>
  );
}
