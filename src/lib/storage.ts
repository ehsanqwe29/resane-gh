import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, open, rename, stat, truncate, unlink } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { env } from "./env";
import { HttpError } from "./errors";

/** Local persistent-volume storage. Keys are server-generated; user input never forms a path. */
const UUID = /^[0-9a-f-]{36}$/;

const safe = (...parts: string[]) => {
  const root = env.storageDir;
  const p = path.join(/* turbopackIgnore: true */ root, ...parts);
  if (!p.startsWith(root + path.sep)) throw new Error("invalid storage path");
  return p;
};

export const tmpPath = (uploadId: string) => {
  if (!UUID.test(uploadId)) throw new Error("invalid upload id");
  return safe("tmp", uploadId);
};

export const filePath = (storageKey: string) => safe("files", storageKey);

export async function ensureStorage() {
  await mkdir(safe("tmp"), { recursive: true });
  await mkdir(safe("files"), { recursive: true });
}

export async function createTemp(uploadId: string) {
  await ensureStorage();
  await (await open(tmpPath(uploadId), "w")).close();
}

/** Streams a request body to a scratch file, aborting as soon as it exceeds `maxBytes`. */
export async function receiveChunk(body: ReadableStream<Uint8Array>, maxBytes: number) {
  await ensureStorage();
  const part = safe("tmp", `part-${randomUUID()}`);
  let size = 0;
  try {
    await pipeline(
      Readable.fromWeb(body as import("node:stream/web").ReadableStream),
      async function* (source) {
        for await (const chunk of source as AsyncIterable<Buffer>) {
          size += chunk.length;
          if (size > maxBytes) throw new HttpError(413, "قطعه فایل بزرگ‌تر از حد مجاز است");
          yield chunk;
        }
      },
      createWriteStream(part),
    );
  } catch (err) {
    await unlink(part).catch(() => {});
    throw err;
  }
  return { part, size };
}

export async function appendChunk(uploadId: string, part: string, offset: number) {
  const target = tmpPath(uploadId);
  // Discard any bytes left by an interrupted earlier attempt.
  await truncate(target, offset);
  await pipeline(createReadStream(part), createWriteStream(target, { flags: "r+", start: offset }));
}

export async function readHead(file: string, length = 16) {
  const handle = await open(file, "r");
  try {
    const buf = Buffer.alloc(length);
    const { bytesRead } = await handle.read(buf, 0, length, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

export async function sha256File(file: string) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk as Buffer);
  return hash.digest("hex");
}

export async function finalize(uploadId: string, storageKey: string) {
  await ensureStorage();
  await rename(tmpPath(uploadId), filePath(storageKey));
}

export async function removeFile(file: string) {
  await unlink(file).catch(() => {});
}

export async function fileSize(file: string) {
  return (await stat(file)).size;
}

export function streamFile(file: string, range?: { start: number; end: number }) {
  return Readable.toWeb(createReadStream(file, range)) as ReadableStream<Uint8Array>;
}
