"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { api, uploadFile } from "./api-client";

export type Option = { value: string | number; label: string; group?: number };
export type Field = {
  name: string;
  label: string;
  type?: "text" | "password" | "tel" | "textarea" | "number" | "checkbox" | "select" | "datetime" | "image";
  options?: Option[];
  numeric?: boolean;
  nullable?: boolean;
  optional?: boolean;
  dependsOn?: string;
  hint?: string;
  default?: unknown;
};

export type Values = Record<string, unknown>;

const pad = (n: number) => String(n).padStart(2, "0");
function toLocalInput(v: unknown) {
  if (!v) return "";
  const d = new Date(v as string);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function initialValues(fields: Field[], row?: Values): Values {
  return Object.fromEntries(
    fields.map((f) => {
      const v = row ? row[f.name] : f.default;
      if (f.type === "checkbox") return [f.name, !!v];
      if (f.type === "datetime") return [f.name, toLocalInput(v)];
      return [f.name, v ?? ""];
    }),
  );
}

export function toPayload(fields: Field[], values: Values): Values {
  const out: Values = {};
  for (const f of fields) {
    const v = values[f.name];
    if (f.type === "checkbox") out[f.name] = !!v;
    else if (v === "" || v === undefined || v === null) {
      if (f.nullable) out[f.name] = null;
      else if (!f.optional) out[f.name] = "";
    } else if (f.type === "datetime") out[f.name] = new Date(v as string).toISOString();
    else if (f.type === "number" || f.numeric) out[f.name] = Number(v);
    else out[f.name] = v;
  }
  return out;
}

function ImageInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [state, setState] = useState("");
  return (
    <div className="space-y-2">
      {value && (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/media/${value}`} alt="" className="h-20 w-32 rounded-lg object-cover" />
          <button type="button" className="btn-ghost" onClick={() => onChange("")}>حذف تصویر</button>
        </div>
      )}
      <input
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.gif"
        className="input"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            setState("در حال بارگذاری…");
            const media = await uploadFile(file, undefined, (p) => setState(`${p}٪`));
            onChange(media.id);
            setState("");
          } catch (err) {
            setState((err as Error).message);
          }
        }}
      />
      {state && <p className="text-xs text-rose-700" aria-live="polite">{state}</p>}
    </div>
  );
}

export function Fields({ fields, values, set }: { fields: Field[]; values: Values; set: (v: Values) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => {
        const value = values[f.name];
        const change = (v: unknown) => {
          const next = { ...values, [f.name]: v };
          for (const child of fields) if (child.dependsOn === f.name) next[child.name] = "";
          set(next);
        };
        const wide = f.type === "textarea" || f.type === "image";
        const inputId = `f-${f.name}`;
        const common = { id: inputId, name: f.name, className: "input", required: !f.optional && !f.nullable };
        let control: ReactNode;
        if (f.type === "checkbox") {
          return (
            <label key={f.name} className="flex min-h-11 items-center gap-2 rounded-xl border border-ink/10 bg-white px-3 text-sm font-medium">
              <input type="checkbox" className="size-5 accent-teal" checked={!!value} onChange={(e) => change(e.target.checked)} />
              {f.label}
            </label>
          );
        } else if (f.type === "textarea") {
          control = <textarea {...common} required={false} rows={6} value={String(value ?? "")} onChange={(e) => change(e.target.value)} />;
        } else if (f.type === "select") {
          const options = f.dependsOn ? f.options?.filter((o) => String(o.group) === String(values[f.dependsOn!])) : f.options;
          control = (
            <select {...common} value={String(value ?? "")} onChange={(e) => change(e.target.value)}>
              <option value="">— انتخاب کنید —</option>
              {options?.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          );
        } else if (f.type === "image") {
          control = <ImageInput value={String(value ?? "")} onChange={change} />;
        } else {
          const type = f.type === "datetime" ? "datetime-local" : (f.type ?? "text");
          control = (
            <input
              {...common}
              type={type}
              dir={["tel", "number", "password", "datetime-local"].includes(type) ? "ltr" : undefined}
              value={String(value ?? "")}
              onChange={(e) => change(e.target.value)}
            />
          );
        }
        return (
          <div key={f.name} className={wide ? "sm:col-span-2" : ""}>
            <label className="label" htmlFor={inputId}>{f.label}</label>
            {control}
            {f.hint && <p className="mt-1 text-xs text-ink/60">{f.hint}</p>}
          </div>
        );
      })}
    </div>
  );
}

export function ApiForm({
  fields,
  endpoint,
  method = "POST",
  submitLabel,
  row,
  extra,
  success = "با موفقیت ذخیره شد",
  reset,
}: {
  fields: Field[];
  endpoint: string;
  method?: string;
  submitLabel: string;
  row?: Values;
  extra?: Values;
  success?: string;
  reset?: boolean;
}) {
  const router = useRouter();
  const [values, set] = useState(() => initialValues(fields, row));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await api<{ redirect?: string }>(endpoint, method, { ...toPayload(fields, values), ...extra });
      if (res.redirect) {
        window.location.assign(res.redirect);
        return;
      }
      setMessage({ ok: true, text: success });
      if (reset) set(initialValues(fields));
      router.refresh();
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Fields fields={fields} values={values} set={set} />
      {message && (
        <p role="status" className={`text-sm font-medium ${message.ok ? "text-teal" : "text-rose-700"}`}>{message.text}</p>
      )}
      <button className="btn w-full sm:w-auto" disabled={busy}>{busy ? "لطفاً صبر کنید…" : submitLabel}</button>
    </form>
  );
}

/** A button performing one API call, with an optional second-click confirmation. */
export function ActionButton({
  endpoint,
  method = "POST",
  body,
  children,
  className = "btn-ghost",
  confirm,
}: {
  endpoint: string;
  method?: string;
  body?: unknown;
  children: ReactNode;
  className?: string;
  confirm?: boolean;
}) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <span className="inline-flex flex-col items-start">
      <button
        type="button"
        className={className}
        disabled={busy}
        onBlur={() => setArmed(false)}
        onClick={async () => {
          if (confirm && !armed) return setArmed(true);
          setBusy(true);
          setError("");
          try {
            const res = await api<{ redirect?: string }>(endpoint, method, body);
            if (res.redirect) window.location.assign(res.redirect);
            else router.refresh();
          } catch (err) {
            setError((err as Error).message);
          }
          setBusy(false);
          setArmed(false);
        }}
      >
        {armed ? "برای تأیید دوباره بزنید" : children}
      </button>
      {error && <span role="alert" className="mt-1 text-xs text-rose-700">{error}</span>}
    </span>
  );
}
