import path from "node:path";

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const env = {
  get appSecret(): string {
    const s = process.env.APP_SECRET;
    if (!s || s.length < 32) throw new Error("APP_SECRET must be set to at least 32 characters");
    return s;
  },
  get appUrl() {
    return process.env.APP_URL || undefined;
  },
  get storageDir() {
    return path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.STORAGE_DIR || "storage");
  },
  get maxUploadBytes() {
    return num(process.env.MAX_UPLOAD_MB, 2048) * 1024 * 1024;
  },
  get userQuotaBytes() {
    return num(process.env.USER_QUOTA_MB, 10240) * 1024 * 1024;
  },
  get trustProxyHops() {
    return num(process.env.TRUST_PROXY_HOPS, 1);
  },
  get cookieSameSite(): "lax" | "strict" | "none" {
    const v = process.env.COOKIE_SAMESITE;
    return v === "none" || v === "strict" ? v : "lax";
  },
  get cookieSecure() {
    if (process.env.COOKIE_SECURE === "false") return false;
    return process.env.NODE_ENV === "production" || this.cookieSameSite === "none";
  },
};

export const CHUNK_BYTES = 5 * 1024 * 1024;
