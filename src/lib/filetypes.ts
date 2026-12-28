export type Kind = "image" | "video" | "audio" | "document";

type FileType = { mime: string; kind: Kind; match: (b: Buffer) => boolean };

const at = (b: Buffer, offset: number, ascii: string) =>
  b.length >= offset + ascii.length && b.toString("latin1", offset, offset + ascii.length) === ascii;
const hex = (b: Buffer, h: string) => b.subarray(0, h.length / 2).toString("hex") === h;

export const FILE_TYPES: Record<string, FileType> = {
  jpg: { mime: "image/jpeg", kind: "image", match: (b) => hex(b, "ffd8ff") },
  jpeg: { mime: "image/jpeg", kind: "image", match: (b) => hex(b, "ffd8ff") },
  png: { mime: "image/png", kind: "image", match: (b) => hex(b, "89504e470d0a1a0a") },
  gif: { mime: "image/gif", kind: "image", match: (b) => at(b, 0, "GIF87a") || at(b, 0, "GIF89a") },
  webp: { mime: "image/webp", kind: "image", match: (b) => at(b, 0, "RIFF") && at(b, 8, "WEBP") },
  mp4: { mime: "video/mp4", kind: "video", match: (b) => at(b, 4, "ftyp") },
  mov: { mime: "video/quicktime", kind: "video", match: (b) => at(b, 4, "ftyp") || at(b, 4, "moov") },
  webm: { mime: "video/webm", kind: "video", match: (b) => hex(b, "1a45dfa3") },
  mp3: {
    mime: "audio/mpeg",
    kind: "audio",
    match: (b) => at(b, 0, "ID3") || (b.length > 1 && b[0] === 0xff && (b[1] & 0xe0) === 0xe0),
  },
  wav: { mime: "audio/wav", kind: "audio", match: (b) => at(b, 0, "RIFF") && at(b, 8, "WAVE") },
  ogg: { mime: "audio/ogg", kind: "audio", match: (b) => at(b, 0, "OggS") },
  m4a: { mime: "audio/mp4", kind: "audio", match: (b) => at(b, 4, "ftyp") },
  pdf: { mime: "application/pdf", kind: "document", match: (b) => at(b, 0, "%PDF-") },
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    kind: "document",
    match: (b) => hex(b, "504b0304"),
  },
};

export function extensionOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i + 1).toLowerCase();
}

export function typeForName(name: string): FileType | null {
  const ext = extensionOf(name);
  return Object.prototype.hasOwnProperty.call(FILE_TYPES, ext) ? FILE_TYPES[ext] : null;
}

/** Validates that the file's leading bytes agree with its extension. */
export function sniff(name: string, head: Buffer): FileType | null {
  const t = typeForName(name);
  return t && t.match(head) ? t : null;
}

export function sanitizeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  return base.replace(/[\u0000-\u001f\u007f"<>|:*?]/g, "").slice(-180) || "file";
}

/** Parses a single-range HTTP Range header. Returns null when absent, "invalid" when unsatisfiable. */
export function parseRange(header: string | null, size: number): { start: number; end: number } | null | "invalid" {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (!m[1] && !m[2])) return "invalid";
  let start: number;
  let end: number;
  if (!m[1]) {
    start = Math.max(size - Number(m[2]), 0);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  }
  return start > end || start >= size ? "invalid" : { start, end };
}
