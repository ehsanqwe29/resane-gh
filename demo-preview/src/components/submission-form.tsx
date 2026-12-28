"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "./api-client";
import { Fields, type Field, type Values } from "./forms";
import { formatBytes } from "@/lib/normalize";

type CategoryOption = { id: number; title: string; festival: string; maxFiles: number; allowedKinds: string };
type ProvinceOption = { name: string; counties: string[] };

export function SubmissionForm({ categories, provinces }: { categories: CategoryOption[]; provinces: ProvinceOption[] }) {
  const router = useRouter();
  const fields: Field[] = [
    { name: "categoryId", label: "جشنواره و بخش", type: "select", numeric: true, options: categories.map((c) => ({ value: c.id, label: `${c.festival} — ${c.title}` })) },
    { name: "title", label: "عنوان اثر" },
    { name: "province", label: "استان", type: "select", options: provinces.map((p) => ({ value: p.name, label: p.name })) },
    {
      name: "county",
      label: "شهرستان",
      type: "select",
      dependsOn: "province",
      options: provinces.flatMap((p) => p.counties.map((name) => ({ value: name, label: name, group: p.name }))),
    },
    { name: "description", label: "توضیحات", type: "textarea" },
  ];
  const [values, setValues] = useState<Values>({});
  const [files, setFiles] = useState<{ name: string; size: number; kind: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const category = categories.find((c) => String(c.id) === String(values.categoryId));

  function kindOf(name: string): string {
    const ext = name.split(".").pop()?.toLowerCase() ?? "";
    if (["jpg", "jpeg", "png", "webp", "gif"].includes(ext)) return "image";
    if (["mp4", "webm", "mov"].includes(ext)) return "video";
    if (["mp3", "wav", "ogg"].includes(ext)) return "audio";
    return "document";
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await api<{ redirect?: string; message?: string }>("/api/submissions", "POST", {
        ...values,
        categoryId: Number(values.categoryId),
        files: files.map((f) => ({ name: f.name, size: f.size, kind: f.kind })),
      });
      if (res.redirect) {
        window.location.assign(res.redirect);
        return;
      }
      setMessage({ ok: true, text: res.message ?? "اثر نمایشی ذخیره شد." });
      router.refresh();
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Fields fields={fields} values={values} set={setValues} />
      <div className="sm:col-span-2">
        <label className="label" htmlFor="demo-files">فایل‌های نمونه (اختیاری)</label>
        <input
          id="demo-files"
          type="file"
          multiple
          className="input"
          onChange={(e) => {
            const selected = Array.from(e.target.files ?? []).slice(0, category?.maxFiles ?? 5);
            setFiles(selected.map((f) => ({ name: f.name, size: f.size, kind: kindOf(f.name) })));
          }}
        />
        <p className="mt-1 text-xs leading-6 text-ink/60">فایل‌ها فقط در مرورگر خوانده می‌شوند و هیچ آپلود یا ذخیره‌سازی واقعی انجام نمی‌شود.</p>
        {files.length > 0 && (
          <ul className="mt-2 space-y-1 text-xs">
            {files.map((f, i) => <li key={`${f.name}-${i}`} className="flex justify-between gap-3 rounded-lg bg-paper p-2"><span className="truncate">{f.name}</span><span dir="ltr">{formatBytes(f.size)}</span></li>)}
          </ul>
        )}
      </div>
      {message && <p role="status" className={`text-sm ${message.ok ? "text-teal" : "text-rose-700"}`}>{message.text}</p>}
      <button className="btn-accent" disabled={busy}>{busy ? "لطفاً صبر کنید…" : "ذخیره پیش‌نویس نمایشی"}</button>
    </form>
  );
}
