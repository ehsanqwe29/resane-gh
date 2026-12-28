"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api-client";

type Props = {
  assignmentId: number;
  criteria: { id: number; title: string; description: string; maxScore: number; weight: number }[];
  scores: Record<string, number>;
  comment: string;
  feedback: string;
  version: number;
  locked: boolean;
};

export function EvaluationForm({ assignmentId, criteria, scores, comment, feedback, version, locked }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(criteria.map((c) => [c.id, scores[c.id]?.toString() ?? ""])),
  );
  const [text, setText] = useState({ comment, feedback });
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(submit: boolean) {
    setBusy(true);
    setMsg(null);
    try {
      await api(`/api/jury/assignments/${assignmentId}`, "PUT", {
        scores: Object.fromEntries(Object.entries(values).filter(([, v]) => v !== "").map(([k, v]) => [k, Number(v)])),
        ...text,
        submit,
        version,
      });
      setMsg({ ok: true, text: submit ? "داوری ثبت نهایی شد" : "پیش‌نویس ذخیره شد" });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    }
    setArmed(false);
    setBusy(false);
  }

  return (
    <fieldset disabled={locked || busy} className="space-y-4">
      {criteria.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`c-${c.id}`} className="min-w-0 flex-1">
            <span className="font-medium">{c.title}</span>
            <span className="block text-xs text-ink/60">{c.description} (ضریب {c.weight})</span>
          </label>
          <div className="flex items-center gap-2" dir="ltr">
            <input id={`c-${c.id}`} type="number" min={0} max={c.maxScore} step="0.5" className="input w-24" value={values[c.id]}
              onChange={(e) => setValues({ ...values, [c.id]: e.target.value })} />
            <span className="text-sm text-ink/60">/ {c.maxScore}</span>
          </div>
        </div>
      ))}
      <div>
        <label className="label" htmlFor="comment">یادداشت محرمانه برای دبیرخانه</label>
        <textarea id="comment" rows={3} className="input" value={text.comment} onChange={(e) => setText({ ...text, comment: e.target.value })} />
      </div>
      <div>
        <label className="label" htmlFor="feedback">بازخورد برای صاحب اثر (بدون نام شما)</label>
        <textarea id="feedback" rows={3} className="input" value={text.feedback} onChange={(e) => setText({ ...text, feedback: e.target.value })} />
      </div>
      {msg && <p role="alert" className={`text-sm ${msg.ok ? "text-teal" : "text-rose-700"}`}>{msg.text}</p>}
      {!locked && (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button type="button" className="btn-ghost w-full sm:w-auto" onClick={() => save(false)}>ذخیره پیش‌نویس</button>
          <button type="button" className="btn w-full sm:w-auto" onClick={() => (armed ? save(true) : setArmed(true))}>
            {armed ? "تأیید ثبت نهایی (غیرقابل ویرایش)" : "ثبت نهایی"}
          </button>
        </div>
      )}
    </fieldset>
  );
}
