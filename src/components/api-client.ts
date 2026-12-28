"use client";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data: Record<string, unknown>,
  ) {
    super(message);
  }
}

export async function api<T = Record<string, unknown>>(url: string, method = "POST", body?: unknown): Promise<T> {
  const isBlob = typeof Blob !== "undefined" && body instanceof Blob;
  const res = await fetch(url, {
    method,
    headers: {
      "x-csrf": "1",
      ...(body !== undefined ? { "content-type": isBlob ? "application/octet-stream" : "application/json" } : {}),
    },
    body: body === undefined ? undefined : isBlob ? (body as Blob) : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? "خطا در ارتباط با سرور", res.status, data);
  return data as T;
}

export async function uploadFile(file: File, submissionId: number | undefined, onProgress: (p: number) => void) {
  const init = await api<{ id: string; chunkSize: number; offset: number }>("/api/uploads", "POST", {
    name: file.name,
    size: file.size,
    submissionId,
  });
  let offset = init.offset;
  let failures = 0;
  while (offset < file.size) {
    try {
      const chunk = file.slice(offset, offset + init.chunkSize);
      offset = (await api<{ offset: number }>(`/api/uploads/${init.id}?offset=${offset}`, "PUT", chunk)).offset;
      failures = 0;
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      if (++failures > 5 || (status && status < 500 && status !== 409)) throw err;
      await new Promise((r) => setTimeout(r, failures * 1500));
      // Ask the server where to resume from.
      offset = (await api<{ offset: number }>(`/api/uploads/${init.id}`, "GET").catch(() => ({ offset }))).offset;
    }
    onProgress(Math.round((offset / file.size) * 100));
  }
  return api<{ id: string }>(`/api/uploads/${init.id}/complete`, "POST");
}
