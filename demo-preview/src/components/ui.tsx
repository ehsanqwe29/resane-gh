import Link from "next/link";
import type { ReactNode } from "react";
import { formatBytes } from "@/lib/normalize";
import { STATUS_LABELS, type SubmissionStatus } from "@/lib/workflow";

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "rejected" || status === "withdrawn"
      ? "bg-rose-100 text-rose-800"
      : status === "needs_revision"
        ? "bg-amber-100 text-amber-800"
        : status === "awarded"
          ? "bg-teal/10 text-teal"
          : "";
  return <span className={`badge ${tone}`}>{STATUS_LABELS[status as SubmissionStatus] ?? status}</span>;
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
      <h1 className="text-xl font-extrabold sm:text-2xl">{title}</h1>
      {children}
    </div>
  );
}

export function Empty({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-dashed border-ink/20 p-8 text-center text-sm text-ink/60 ${className}`}>{children}</div>;
}

export function Pager({ page, total, size, query }: { page: number; total: number; size: number; query?: Record<string, string> }) {
  const pages = Math.ceil(total / size);
  if (pages <= 1) return null;
  const href = (p: number) => `?${new URLSearchParams({ ...query, page: String(p) })}`;
  return (
    <nav className="mt-4 flex items-center justify-center gap-3 text-sm" aria-label="صفحه‌بندی">
      {page > 1 && <Link className="btn-ghost" href={href(page - 1)}>قبلی</Link>}
      <span>صفحه {page.toLocaleString("fa-IR")} از {pages.toLocaleString("fa-IR")}</span>
      {page < pages && <Link className="btn-ghost" href={href(page + 1)}>بعدی</Link>}
    </nav>
  );
}

export function Paragraphs({ text }: { text: string }) {
  return (
    <div className="space-y-4 leading-8">
      {text.split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
    </div>
  );
}

export type DemoFile = { id: number; name: string; size: number; kind: string };

/** فایل‌های Demo فقط metadata ساختگی هستند؛ محتوای واقعی آپلود/دانلود نمی‌شود. */
export function FileList({ files }: { files: DemoFile[] }) {
  if (!files.length) return <Empty>فایلی ثبت نشده است. در Demo آپلود واقعی انجام نمی‌شود.</Empty>;
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {files.map((f, i) => (
        <li key={f.id} className="min-w-0 rounded-xl border border-ink/10 p-3">
          {f.kind === "image" ? (
            // تصویر نمونه فقط برای نمایش ظاهر است، نه محتوای فایل واقعی.
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/images/hero.jpg" alt="تصویر نمونه نمایشی" className="mb-2 max-h-48 w-full rounded-lg object-cover opacity-70" />
          ) : (
            <div className="mb-2 grid h-24 place-items-center rounded-lg bg-ink/5 text-sm text-ink/50">
              پیش‌نمایش واقعی در Demo فعال نیست
            </div>
          )}
          <p className="truncate text-sm font-medium">{f.name ?? `فایل نمایشی ${i + 1}`}</p>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-ink/60">
            <span dir="ltr">{formatBytes(f.size)}</span>
            <span className="badge">فایل ساختگی</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
