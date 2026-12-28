"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { uploadFile } from "./api-client";

export function Uploader({ submissionId, accept }: { submissionId: number; accept: string }) {
  const router = useRouter();
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  return (
    <div className="space-y-2">
      <label className="label" htmlFor="upload">افزودن فایل</label>
      <input
        id="upload"
        type="file"
        accept={accept}
        className="input"
        disabled={progress !== null}
        onChange={async (e) => {
          const input = e.target;
          const file = input.files?.[0];
          if (!file) return;
          setError("");
          setProgress(0);
          try {
            await uploadFile(file, submissionId, setProgress);
            router.refresh();
          } catch (err) {
            setError((err as Error).message);
          }
          setProgress(null);
          input.value = "";
        }}
      />
      <p className="text-xs text-ink/60">فرمت‌های مجاز: {accept}. بارگذاری قطعه‌ای است و در قطع موقت شبکه ادامه می‌یابد؛ صفحه را نبندید.</p>
      {progress !== null && (
        <div aria-live="polite">
          <progress className="h-2 w-full accent-teal" value={progress} max={100} />
          <span className="text-xs">{progress}٪</span>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    </div>
  );
}
