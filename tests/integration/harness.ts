/** Boots a real production server against a freshly migrated database and a mock SMS gateway. */
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import pg from "pg";

const ADMIN_URL = process.env.TEST_ADMIN_DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/postgres";
const DB_NAME = "app_integration_test";
export const DB_URL = ADMIN_URL.replace(/\/[^/]*$/, `/${DB_NAME}`);
const PORT = 3105;
export const BASE = `http://127.0.0.1:${PORT}`;
export const ADMIN = { mobile: "09100000001", password: "Integration-Admin-1" };

export const sms = new Map<string, string>();
let server: ChildProcess;
let mock: Server;
export let storage: string;
export let serverLog = "";

export async function sql(text: string, url = DB_URL) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    return (await client.query(text)).rows;
  } finally {
    await client.end();
  }
}

export function runMigrations() {
  return execFileSync("node", ["scripts/migrate.mjs"], { env: { ...process.env, DATABASE_URL: DB_URL } }).toString();
}

export async function start() {
  await sql(`drop database if exists ${DB_NAME} with (force)`, ADMIN_URL);
  await sql(`create database ${DB_NAME}`, ADMIN_URL);
  runMigrations();

  mock = createServer((req, res) => {
    const url = new URL(req.url!, "http://x");
    sms.set(url.searchParams.get("receptor")!, url.searchParams.get("token")!);
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ return: { status: 200 } }));
  });
  await new Promise<void>((r) => mock.listen(3106, "127.0.0.1", r));

  storage = mkdtempSync(path.join(tmpdir(), "festival-store-"));
  server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      DATABASE_URL: DB_URL,
      APP_SECRET: "integration-test-secret-0123456789abcdef",
      APP_URL: "",
      ADMIN_MOBILE: ADMIN.mobile,
      ADMIN_PASSWORD: ADMIN.password,
      STORAGE_DIR: storage,
      SMS_PROVIDER: "kavenegar",
      SMS_API_KEY: "test-key",
      SMS_TEMPLATE: "otp",
      SMS_API_BASE_URL: "http://127.0.0.1:3106",
      COOKIE_SAMESITE: "lax",
      COOKIE_SECURE: "true",
      MAX_UPLOAD_MB: "300",
    },
  });
  server.stdout!.on("data", (d) => (serverLog += d));
  server.stderr!.on("data", (d) => (serverLog += d));
  for (let i = 0; i < 120; i++) {
    const ok = await fetch(`${BASE}/api/health`).then((r) => r.ok).catch(() => false);
    if (ok && serverLog.includes("bootstrap complete")) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`server did not become healthy:\n${serverLog}`);
}

export async function stop() {
  server?.kill();
  mock?.close();
  if (storage) rmSync(storage, { recursive: true, force: true });
}

export const serverPid = () => server.pid!;

let ipCounter = 0;

/** A cookie-holding HTTP client with its own source address (rate limits are per address). */
export class Client {
  cookie = "";
  ip = `10.0.${Math.floor(++ipCounter / 250)}.${ipCounter % 250}`;

  async raw(url: string, init: RequestInit & { csrf?: boolean } = {}) {
    const headers = new Headers(init.headers);
    headers.set("x-forwarded-for", this.ip);
    if (this.cookie) headers.set("cookie", this.cookie);
    if (init.csrf !== false) headers.set("x-csrf", "1");
    const res = await fetch(BASE + url, { ...init, headers, redirect: "manual" });
    const set = res.headers.get("set-cookie");
    if (set?.startsWith("sid=")) this.cookie = set.split(";")[0] === "sid=" ? "" : set.split(";")[0];
    return res;
  }

  async call(method: string, url: string, body?: unknown) {
    const res = await this.raw(url, {
      method,
      headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data: any = await res.json().catch(() => ({}));
    return { status: res.status, data, res };
  }

  async upload(name: string, content: Buffer, submissionId?: number) {
    const init = await this.call("POST", "/api/uploads", { name, size: content.length, submissionId });
    if (init.status !== 201) return init;
    for (let offset = 0; offset < content.length; offset += init.data.chunkSize) {
      const res = await this.raw(`/api/uploads/${init.data.id}?offset=${offset}`, {
        method: "PUT",
        body: new Uint8Array(content.subarray(offset, offset + init.data.chunkSize)),
      });
      if (!res.ok) throw new Error(`chunk failed ${res.status} ${await res.text()}`);
    }
    return this.call("POST", `/api/uploads/${init.data.id}/complete`);
  }
}
