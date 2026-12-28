import Link from "next/link";
import type { ReactNode } from "react";
import { formatBytes } from "@/lib/normalize";
import { STATUS_LABELS, type Status } from "@/lib/workflow";

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "rejected" || status === "withdrawn"
      ? "bg-rose-100 text-rose-800"
      : status === "needs_revision"
        ? "bg-amber-100 text-amber-800"
        : "";
  return <span className={`badge ${tone}`}>{STATUS_LABELS[status as Status] ?? status}</span>;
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
    <nav className="mt-5 flex flex-wrap items-center justify-center gap-3 text-sm" aria-label="صفحه‌بندی">
      {page > 1 && <Link className="btn-ghost" href={href(page - 1)}>قبلی</Link>}
      <span className="min-h-11 content-center text-center">صفحه {page.toLocaleString("fa-IR")} از {pages.toLocaleString("fa-IR")}</span>
      {page < pages && <Link className="btn-ghost" href={href(page + 1)}>بعدی</Link>}
    </nav>
  );
}

export function Paragraphs({ text }: { text: string }) {
  // Rendered as text nodes: user-authored content is never interpreted as HTML.
  return (
    <div className="space-y-4 leading-8">
      {text.split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
    </div>
  );
}

export function FileList({
  files,
  actions,
}: {
  files: { id: string; kind: string; size: number; name?: string }[];
  actions?: (id: string) => ReactNode;
}) {
  if (!files.length) return <Empty>فایلی بارگذاری نشده است.</Empty>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
      {files.map((f, i) => {
        const src = `/api/media/${f.id}`;
        return (
          <li key={f.id} className="min-w-0 rounded-xl border border-ink/10 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.kind === "image" && <img src={src} alt={f.name ?? `فایل ${i + 1}`} className="mb-2 max-h-72 w-full rounded-lg object-contain" />}
            {f.kind === "video" && <video src={src} controls preload="metadata" className="mb-2 max-h-72 w-full rounded-lg bg-black" />}
            {f.kind === "audio" && <audio src={src} controls preload="metadata" className="mb-2 w-full" />}
            <p className="truncate text-sm font-medium">{f.name ?? `فایل ${i + 1}`}</p>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-ink/60">
              <span dir="ltr">{formatBytes(f.size)}</span>
              <span className="flex items-center gap-2">
                <a href={src} className="font-semibold text-teal hover:underline">دریافت</a>
                {actions?.(f.id)}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
