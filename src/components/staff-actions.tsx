"use client";

import { useState } from "react";
import { ActionButton } from "./forms";

export function StatusActions({
  submissionId,
  version,
  options,
}: {
  submissionId: number;
  version: number;
  options: { value: string; label: string }[];
}) {
  const [note, setNote] = useState("");
  if (!options.length) return <p className="text-sm text-ink/60">در این وضعیت اقدامی در دسترس نیست.</p>;
  return (
    <div className="space-y-3">
      <textarea className="input" rows={2} placeholder="توضیح (برای صاحب اثر نمایش داده می‌شود)" value={note}
        onChange={(e) => setNote(e.target.value)} aria-label="توضیح تغییر وضعیت" />
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {options.map((o) => (
          <ActionButton key={o.value} endpoint={`/api/submissions/${submissionId}/transition`}
            className="btn-ghost w-full sm:w-auto"
            body={{ to: o.value, version, note, as: "staff" }} confirm>
            {o.label}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}

export function ReasonAction({ endpoint, label }: { endpoint: string; label: string }) {
  const [reason, setReason] = useState("");
  return (
    <div className="flex flex-wrap items-start gap-2">
      <input className="input w-full sm:max-w-72" placeholder="دلیل" aria-label="دلیل" value={reason} onChange={(e) => setReason(e.target.value)} />
      <ActionButton endpoint={endpoint} body={{ reason }} className="btn-ghost w-full sm:w-auto" confirm>{label}</ActionButton>
    </div>
  );
}
