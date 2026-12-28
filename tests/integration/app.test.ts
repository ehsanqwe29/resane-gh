import { createHash, randomBytes } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ADMIN, BASE, Client, runMigrations, serverLog, serverPid, sms, sql, start, stop, storage } from "./harness";

const PASSWORD = "Test-Password-123";
const PNG = Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), randomBytes(2000)]);
const iso = (days: number) => new Date(Date.now() + days * 86400_000).toISOString();

const anon = new Client();
const root = new Client();
const c: Record<string, Client> = {};
const userId: Record<string, number> = {};
const ids = {} as Record<"province" | "county" | "festival" | "category" | "criterion" | "submission" | "judge" | "judge2" | "assignment", number>;
let mediaId = "";

async function login(client: Client, mobile: string, password = PASSWORD) {
  return client.call("POST", "/api/auth/login", { mobile, password });
}

async function register(mobile: string, name: string) {
  const client = new Client();
  await client.call("POST", "/api/auth/otp", { mobile, purpose: "register" });
  const res = await client.call("POST", "/api/auth/register", { mobile, password: PASSWORD, fullName: name, code: sms.get(mobile) });
  expect(res.status, JSON.stringify(res.data)).toBe(200);
  return client;
}

beforeAll(start);
afterAll(stop);

describe("database migrations and bootstrap", () => {
  it("creates the schema on an empty database and is re-runnable", async () => {
    const tables = await sql("select table_name from information_schema.tables where table_schema='public'");
    expect(tables.length).toBe(28);
    expect(runMigrations()).toContain("migrations applied");
  });
  it("seeds reference data only", async () => {
    const [r] = await sql(`select (select count(*)::int from provinces) p, (select count(*)::int from counties) c,
      (select count(*)::int from roles) r, (select count(*)::int from news) n, (select count(*)::int from users) u`);
    expect(r).toEqual({ p: 31, c: 484, r: 6, n: 0, u: 1 });
    ids.province = (await sql("select id from provinces order by id limit 1"))[0].id;
    ids.county = (await sql(`select id from counties where province_id=${ids.province} limit 1`))[0].id;
  });
  it("reports health", async () => {
    const res = await anon.call("GET", "/api/health");
    expect(res.data).toEqual({ ok: true, checks: { database: true, schema: true, storage: true } });
  });
});

describe("authentication", () => {
  it("logs in the bootstrap administrator with hardened cookie flags", async () => {
    const res = await login(root, ADMIN.mobile, ADMIN.password);
    expect(res.status).toBe(200);
    const cookie = res.res.headers.get("set-cookie")!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=lax/i);
  });
  it("requires a valid single-use SMS code to register", async () => {
    const client = new Client();
    const mobile = "09120000011";
    const base = { mobile, password: PASSWORD, fullName: "کاربر آزمایشی" };
    expect((await client.call("POST", "/api/auth/register", base)).status).toBe(400);
    expect((await client.call("POST", "/api/auth/otp", { mobile, purpose: "register" })).status).toBe(200);
    expect((await client.call("POST", "/api/auth/otp", { mobile, purpose: "register" })).status).toBe(429);
    const code = sms.get(mobile)!;
    const wrong = code === "000000" ? "111111" : "000000";
    expect((await client.call("POST", "/api/auth/register", { ...base, code: wrong })).status).toBe(400);
    expect((await client.call("POST", "/api/auth/register", { ...base, code })).status).toBe(200);
    expect((await client.call("POST", "/api/auth/register", { ...base, code })).status).toBe(400);
    c.participant = client;
    const [row] = await sql(`select code_hash from otp_requests where mobile='${mobile}'`);
    expect(row.code_hash).not.toContain(code);
  });
  it("locks a code after five wrong guesses", async () => {
    const client = new Client();
    const mobile = "09120000012";
    await client.call("POST", "/api/auth/otp", { mobile, purpose: "register" });
    const code = sms.get(mobile)!;
    const body = { mobile, password: PASSWORD, fullName: "کاربر دوم" };
    for (let i = 0; i < 5; i++) await client.call("POST", "/api/auth/register", { ...body, code: code === "000000" ? "111111" : "000000" });
    expect((await client.call("POST", "/api/auth/register", { ...body, code })).status).toBe(400);
  });
  it("does not reveal whether a number is registered", async () => {
    const res = await new Client().call("POST", "/api/auth/otp", { mobile: "09129999999", purpose: "login" });
    expect(res.status).toBe(200);
    expect(sms.has("09129999999")).toBe(false);
  });
  it("supports OTP login for participants but not for staff", async () => {
    const p = new Client();
    await register("09120000013", "کاربر پیامکی");
    await sql("delete from rate_limits where key like 'otp:cooldown:%'");
    await p.call("POST", "/api/auth/otp", { mobile: "09120000013", purpose: "login" });
    expect((await p.call("POST", "/api/auth/login", { mobile: "09120000013", code: sms.get("09120000013") })).status).toBe(200);
    const s = new Client();
    await s.call("POST", "/api/auth/otp", { mobile: ADMIN.mobile, purpose: "login" });
    expect((await s.call("POST", "/api/auth/login", { mobile: ADMIN.mobile, code: sms.get(ADMIN.mobile) })).status).toBe(401);
  });
  it("resets a password and revokes existing sessions", async () => {
    const mobile = "09120000014";
    const old = await register(mobile, "بازیابی رمز");
    await sql("delete from rate_limits where key like 'otp:cooldown:%'");
    const other = new Client();
    await other.call("POST", "/api/auth/otp", { mobile, purpose: "reset" });
    expect((await other.call("POST", "/api/auth/reset", { mobile, code: sms.get(mobile), password: "Brand-New-Pass-9" })).status).toBe(200);
    expect((await old.call("GET", "/api/me")).status).toBe(401);
    expect((await login(new Client(), mobile)).status).toBe(401);
    expect((await login(new Client(), mobile, "Brand-New-Pass-9")).status).toBe(200);
  });
  it("rate-limits password guessing", async () => {
    const client = new Client();
    let status = 0;
    for (let i = 0; i < 12; i++) status = (await login(client, "09127777777", "nope-nope-nope")).status;
    expect(status).toBe(429);
  });
  it("invalidates the session on logout", async () => {
    const client = new Client();
    await login(client, "09120000011");
    const stolen = client.cookie;
    await client.call("POST", "/api/auth/logout");
    client.cookie = stolen;
    expect((await client.call("GET", "/api/me")).status).toBe(401);
  });
  it("blocks cross-site writes", async () => {
    const noHeader = await c.participant.raw("/api/auth/logout", { method: "POST", csrf: false });
    expect(noHeader.status).toBe(403);
    const foreign = await c.participant.raw("/api/auth/logout", { method: "POST", headers: { origin: "https://evil.example" } });
    expect(foreign.status).toBe(403);
    expect((await c.participant.call("GET", "/api/me")).status).toBe(200);
  });
});

describe("roles and administration", () => {
  it("creates one account per role", async () => {
    for (const [i, role] of ["admin", "editor", "secretary", "judge", "participant"].entries()) {
      const mobile = `0913000000${i}`;
      const res = await root.call("POST", "/api/admin/users", { mobile, fullName: `کاربر ${role}`, password: PASSWORD, roles: [role] });
      expect(res.status, JSON.stringify(res.data)).toBe(201);
      userId[role] = res.data.id;
      const client = new Client();
      expect((await login(client, mobile)).status).toBe(200);
      c[role === "participant" ? "other" : role] = client;
    }
    c.superadmin = root;
    c.anon = anon;
  });

  const matrix: [string, string, unknown, string[]][] = [
    ["GET", "/api/admin/users", undefined, ["superadmin", "admin"]],
    ["GET", "/api/admin/audit", undefined, ["superadmin", "admin"]],
    ["GET", "/api/admin/settings", undefined, ["superadmin", "admin"]],
    ["GET", "/api/admin/news", undefined, ["superadmin", "admin", "editor"]],
    ["GET", "/api/admin/festivals", undefined, ["superadmin", "admin"]],
    ["GET", "/api/admin/counties", undefined, ["superadmin", "admin"]],
    ["POST", "/api/admin/judges", {}, ["superadmin", "admin", "secretary"]],
    ["POST", "/api/admin/assignments", {}, ["superadmin", "admin", "secretary"]],
    ["POST", "/api/admin/evaluations/999/reopen", { reason: "x" }, ["superadmin", "admin", "secretary"]],
    ["GET", "/api/jury/assignments", undefined, ["superadmin", "judge"]],
    ["GET", "/api/submissions", undefined, ["superadmin", "admin", "participant", "other"]],
  ];
  it.each(matrix)("%s %s is restricted by role", async (method, url, body, allowed) => {
    for (const role of ["anon", "participant", "other", "judge", "editor", "secretary", "admin", "superadmin"]) {
      const { status } = await c[role].call(method, url, body);
      if (allowed.includes(role)) expect([401, 403], `${role} ${url}`).not.toContain(status);
      else expect(status, `${role} ${url}`).toBe(role === "anon" ? 401 : 403);
    }
  });

  it("protects panel pages on the server", async () => {
    for (const url of ["/admin", "/admin/users", "/admin/news", "/admin/audit", "/admin/submissions", "/jury"]) {
      for (const [role, target] of [["anon", "/login"], ["participant", "/forbidden"]]) {
        const res = await c[role].raw(url);
        const body = await res.text();
        const redirected = res.headers.get("location") === target || body.includes(`NEXT_REDIRECT;replace;${target}`) || body.includes(`url=${target}`);
        expect(redirected, `${role} ${url} → ${res.status}`).toBe(true);
        expect(body).not.toContain(ADMIN.mobile);
      }
    }
    const editorUsers = await (await c.editor.raw("/admin/users")).text();
    expect(editorUsers).not.toContain(ADMIN.mobile);
  });

  it("prevents privilege escalation", async () => {
    expect((await c.admin.call("PATCH", `/api/admin/users/${userId.participant}`, { roles: ["superadmin"] })).status).toBe(403);
    expect((await c.admin.call("PATCH", `/api/admin/users/1`, { password: "Hijacked-Pass-1" })).status).toBe(403);
    expect((await c.admin.call("PATCH", `/api/admin/users/${userId.admin}`, { roles: ["superadmin"] })).status).toBe(403);
    expect((await c.admin.call("POST", "/api/admin/users", { mobile: "09135555555", fullName: "x y z", password: PASSWORD, roles: ["admin"] })).status).toBe(403);
  });
});

describe("festival, submission and upload", () => {
  it("lets an admin configure a festival", async () => {
    const f = await root.call("POST", "/api/admin/festivals", {
      title: "جشنواره آزمون", slug: "test-fest", summary: "s", description: "d", status: "published",
      submissionStart: iso(-1), submissionEnd: iso(10), blindJudging: true,
    });
    expect(f.status, JSON.stringify(f.data)).toBe(201);
    ids.festival = f.data.id;
    const cat = await root.call("POST", "/api/admin/categories", {
      festivalId: ids.festival, title: "عکس", description: "", allowedKinds: "image,video", maxFiles: 3,
    });
    ids.category = cat.data.id;
    const cr = await root.call("POST", "/api/admin/criteria", { festivalId: ids.festival, title: "ترکیب", description: "", maxScore: 20, weight: 1, sortOrder: 1 });
    expect(cr.status).toBe(201);
    ids.criterion = cr.data.id;
    const bad = await root.call("POST", "/api/admin/festivals", {
      title: "بد", slug: "bad", summary: "", description: "", status: "draft", submissionStart: iso(5), submissionEnd: iso(1), blindJudging: true,
    });
    expect(bad.status).toBe(400);
  });

  it("creates a draft that only its owner can see or change", async () => {
    await login(c.participant, "09120000011");
    const res = await c.participant.call("POST", "/api/submissions", {
      categoryId: ids.category, provinceId: ids.province, countyId: ids.county, title: "اثر من", description: "توضیح",
    });
    expect(res.status, JSON.stringify(res.data)).toBe(201);
    ids.submission = res.data.id;
    const url = `/api/submissions/${ids.submission}`;
    expect((await c.other.call("GET", url)).status).toBe(404);
    expect((await c.other.call("PATCH", url, { title: "hack", description: "", version: 1 })).status).toBe(404);
    expect((await c.other.call("DELETE", url)).status).toBe(404);
    expect((await c.other.call("POST", `${url}/transition`, { to: "withdrawn", version: 1 })).status).toBe(404);
    expect((await c.other.call("POST", "/api/uploads", { name: "a.png", size: 10, submissionId: ids.submission })).status).toBe(404);
    expect((await c.participant.call("POST", `${url}/transition`, { to: "approved", version: 1 })).status).toBe(409);
    expect((await c.participant.call("POST", `${url}/transition`, { to: "approved", version: 1, as: "staff" })).status).toBe(403);
    expect((await c.participant.call("POST", `${url}/transition`, { to: "submitted", version: 1 })).status).toBe(400);
  });

  it("rejects dangerous or mismatched files", async () => {
    const s = ids.submission;
    expect((await c.participant.upload("x.svg", Buffer.from("<svg onload=alert(1)>"), s)).status).toBe(415);
    expect((await c.participant.upload("x.html", Buffer.from("<script>"), s)).status).toBe(415);
    expect((await c.participant.upload("fake.png", Buffer.from("<html>not an image</html>"), s)).status).toBe(415);
    expect((await c.participant.upload("doc.pdf", Buffer.from("%PDF-1.7"), s)).status).toBe(415); // kind not allowed here
    expect((await c.participant.call("POST", "/api/uploads", { name: "big.mp4", size: 301 * 1024 * 1024, submissionId: s })).status).toBe(413);
  });

  it("enforces offsets and declared size during chunked upload", async () => {
    const init = await c.participant.call("POST", "/api/uploads", { name: "r.png", size: PNG.length, submissionId: ids.submission });
    const url = `/api/uploads/${init.data.id}`;
    const put = (offset: number, body: Buffer) => c.participant.raw(`${url}?offset=${offset}`, { method: "PUT", body: new Uint8Array(body) });
    expect((await put(100, PNG.subarray(100))).status).toBe(409);
    expect((await put(0, Buffer.concat([PNG, PNG]))).status).toBe(413);
    expect((await put(0, PNG.subarray(0, 700))).status).toBe(200);
    expect((await c.participant.call("POST", `${url}/complete`)).status).toBe(409);
    expect((await c.other.call("GET", url)).status).toBe(404);
    expect((await c.participant.call("GET", url)).data.offset).toBe(700);
    expect((await put(700, PNG.subarray(700))).status).toBe(200);
    const done = await c.participant.call("POST", `${url}/complete`);
    expect(done.status, JSON.stringify(done.data)).toBe(200);
    expect(done.data.sha256).toBe(createHash("sha256").update(PNG).digest("hex"));
    mediaId = done.data.id;
  });

  it("serves private media only to authorised users", async () => {
    const url = `/api/media/${mediaId}`;
    const own = await c.participant.raw(url);
    expect(own.status).toBe(200);
    expect(Buffer.from(await own.arrayBuffer()).equals(PNG)).toBe(true);
    expect(own.headers.get("cache-control")).toContain("no-store");
    expect(own.headers.get("x-content-type-options")).toBe("nosniff");
    for (const role of ["anon", "other", "judge", "editor"]) expect((await c[role].raw(url)).status, role).toBe(404);
    expect((await c.secretary.raw(url)).status).toBe(200);
    const part = await c.participant.raw(url, { headers: { range: "bytes=0-7" } });
    expect(part.status).toBe(206);
    expect(part.headers.get("content-range")).toBe(`bytes 0-7/${PNG.length}`);
    expect((await c.participant.raw(url, { headers: { range: "bytes=999999-" } })).status).toBe(416);
    expect((await c.anon.raw("/api/media/..%2F..%2Fetc%2Fpasswd")).status).toBe(404);
  });

  it("refuses to publish a private file through a news image", async () => {
    const res = await c.editor.call("POST", "/api/admin/news", { title: "n", slug: "leak", summary: "", body: "", status: "draft", imageMediaId: mediaId });
    expect(res.status).toBe(400);
  });

  it("handles a 250 MB file with bounded server memory", async () => {
    const size = 250 * 1024 * 1024;
    const chunk = randomBytes(5 * 1024 * 1024);
    const first = Buffer.from(chunk);
    first.write("ftypisom", 4, "latin1");
    const init = await c.participant.call("POST", "/api/uploads", { name: "large.mp4", size, submissionId: ids.submission });
    expect(init.status, JSON.stringify(init.data)).toBe(201);
    const hash = createHash("sha256");
    const rss = () => Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${serverPid()}/status`, "utf8"))?.[1] ?? 0) / 1024;
    const before = rss();
    let peak = before;
    const began = Date.now();
    for (let offset = 0; offset < size; offset += chunk.length) {
      const body = offset === 0 ? first : chunk;
      hash.update(body);
      const res = await c.participant.raw(`/api/uploads/${init.data.id}?offset=${offset}`, { method: "PUT", body: new Uint8Array(body) });
      expect(res.status).toBe(200);
      peak = Math.max(peak, rss());
    }
    const done = await c.participant.call("POST", `/api/uploads/${init.data.id}/complete`);
    expect(done.status, JSON.stringify(done.data)).toBe(200);
    expect(done.data.sha256).toBe(hash.digest("hex"));
    console.log(`large file: 250MB in ${(Date.now() - began) / 1000}s, server RSS ${before.toFixed(0)} → peak ${peak.toFixed(0)} MB`);
    const tail = await c.participant.raw(`/api/media/${done.data.id}`, { headers: { range: "bytes=-1024" } });
    expect(Buffer.from(await tail.arrayBuffer()).equals(chunk.subarray(chunk.length - 1024))).toBe(true);
    expect((await c.participant.call("DELETE", `/api/media/${done.data.id}`)).status).toBe(200);
    expect(readdirSync(`${storage}/files`).length).toBe(1);
    expect(readdirSync(`${storage}/tmp`).filter((f) => f.startsWith("part-"))).toHaveLength(0);
  });
});

describe("review, judging and status transitions", () => {
  const status = async () => (await sql(`select status, version, final_score from submissions where id=${ids.submission}`))[0];
  const staff = async (client: Client, to: string) =>
    client.call("POST", `/api/submissions/${ids.submission}/transition`, { to, version: (await status()).version, as: "staff" });

  it("locks the submission after sending and resolves concurrent reviews once", async () => {
    const url = `/api/submissions/${ids.submission}`;
    expect((await c.participant.call("POST", `${url}/transition`, { to: "submitted", version: (await status()).version })).status).toBe(200);
    expect((await c.participant.call("PATCH", url, { title: "late", description: "", version: (await status()).version })).status).toBe(409);
    expect((await c.participant.call("DELETE", `/api/media/${mediaId}`)).status).toBe(409);
    const version = (await status()).version;
    const both = await Promise.all(
      [c.secretary, c.admin].map((x) => x.call("POST", `${url}/transition`, { to: "under_review", version, as: "staff" })),
    );
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await staff(c.secretary, "awarded")).status).toBe(409);
    expect((await staff(c.secretary, "approved")).status).toBe(200);
  });

  it("assigns judges with conflict-of-interest protection", async () => {
    const j1 = await c.secretary.call("POST", "/api/admin/judges", { mobile: "09130000003" });
    expect(j1.status, JSON.stringify(j1.data)).toBe(201);
    ids.judge = j1.data.id;
    ids.judge2 = (await c.secretary.call("POST", "/api/admin/judges", { mobile: "09120000013" })).data.id;
    const self = await c.secretary.call("POST", "/api/admin/judges", { mobile: "09120000011" });
    const coi = await c.secretary.call("POST", "/api/admin/assignments", { submissionId: ids.submission, judgeId: self.data.id });
    expect(coi.status).toBe(409);
    const a = await c.secretary.call("POST", "/api/admin/assignments", { submissionId: ids.submission, judgeId: ids.judge });
    expect(a.status, JSON.stringify(a.data)).toBe(201);
    ids.assignment = a.data.id;
    expect((await c.secretary.call("POST", "/api/admin/assignments", { submissionId: ids.submission, judgeId: ids.judge })).status).toBe(409);
    expect((await status()).status).toBe("in_judging");
  });

  it("blocks staff from handling their own work and from moving a used category", async () => {
    const own = await root.call("POST", "/api/submissions", {
      categoryId: ids.category, provinceId: ids.province, countyId: ids.county, title: "اثر مدیر", description: "",
    });
    await root.upload("own.png", PNG, own.data.id);
    await root.call("POST", `/api/submissions/${own.data.id}/transition`, { to: "submitted", version: 1 });
    expect((await root.call("POST", `/api/submissions/${own.data.id}/transition`, { to: "approved", version: 2, as: "staff" })).status).toBe(403);
    expect((await c.secretary.call("POST", `/api/submissions/${own.data.id}/transition`, { to: "approved", version: 2, as: "staff" })).status).toBe(200);
    expect((await root.call("POST", "/api/admin/assignments", { submissionId: own.data.id, judgeId: ids.judge })).status).toBe(403);
    const other = await root.call("POST", "/api/admin/festivals", {
      title: "دوم", slug: "second", summary: "", description: "", status: "draft", submissionStart: iso(1), submissionEnd: iso(2), blindJudging: true,
    });
    expect((await root.call("PATCH", `/api/admin/categories/${ids.category}`, { festivalId: other.data.id })).status).toBe(409);
    await root.call("DELETE", `/api/media/${(await sql(`select id from media_files where submission_id=${own.data.id}`))[0].id}`);
  });

  it("shows a judge only assigned work, anonymously", async () => {
    const mine = await c.judge.call("GET", `/api/jury/assignments/${ids.assignment}`);
    expect(mine.status).toBe(200);
    expect(mine.data.submission.author).toBeNull();
    expect(JSON.stringify(mine.data)).not.toContain("09120000011");
    expect(JSON.stringify(mine.data)).not.toContain("کاربر آزمایشی");
    const file = await c.judge.raw(`/api/media/${mediaId}`);
    expect(file.status).toBe(200);
    expect(file.headers.get("content-disposition")).not.toContain("r.png");
    const judge2 = new Client();
    await login(judge2, "09120000013");
    c.judge2 = judge2;
    expect((await judge2.call("GET", `/api/jury/assignments/${ids.assignment}`)).status).toBe(404);
    expect((await judge2.raw(`/api/media/${mediaId}`)).status).toBe(404);
  });

  it("removes access when a judge recuses", async () => {
    const a = await c.secretary.call("POST", "/api/admin/assignments", { submissionId: ids.submission, judgeId: ids.judge2 });
    expect((await c.judge2.raw(`/api/media/${mediaId}`)).status).toBe(200);
    expect((await c.judge2.call("POST", `/api/jury/assignments/${a.data.id}/recuse`, { reason: "آشنایی" })).status).toBe(200);
    expect((await c.judge2.raw(`/api/media/${mediaId}`)).status).toBe(404);
    expect((await c.judge2.call("GET", `/api/jury/assignments/${a.data.id}`)).status).toBe(404);
  });

  it("validates, locks, reopens and aggregates evaluations", async () => {
    const url = `/api/jury/assignments/${ids.assignment}`;
    const put = (score: number | null, submit: boolean, version: number) =>
      c.judge.call("PUT", url, { scores: score === null ? {} : { [ids.criterion]: score }, comment: "محرمانه", feedback: "خوب بود", submit, version });
    expect((await put(25, false, 0)).status).toBe(400);
    expect((await put(null, true, 0)).status).toBe(400);
    expect((await put(10, false, 0)).status).toBe(200);
    expect((await put(11, false, 0)).status).toBe(409);
    expect((await put(15, true, 1)).status).toBe(200);
    expect((await put(20, true, 2)).status).toBe(409);
    expect(await status()).toMatchObject({ status: "judged", final_score: "75.00" });
    const [e] = await sql(`select id from evaluations where assignment_id=${ids.assignment}`);
    expect((await c.judge.call("POST", `/api/admin/evaluations/${e.id}/reopen`, { reason: "x" })).status).toBe(403);
    expect((await c.secretary.call("POST", `/api/admin/evaluations/${e.id}/reopen`, { reason: "بازبینی" })).status).toBe(200);
    expect(await status()).toMatchObject({ status: "in_judging", final_score: null });
    expect((await put(18, true, 3)).status).toBe(200);
    expect(await status()).toMatchObject({ status: "judged", final_score: "90.00" });
    const history = await sql(`select action from evaluation_history where evaluation_id=${e.id} order by id`);
    expect(history.map((h) => h.action)).toEqual(["save", "submit", "reopen", "submit"]);
    expect((await staff(c.secretary, "awarded")).status).toBe(200);
  });

  it("shows the owner feedback but not judge identity or private notes", async () => {
    const page = await (await c.participant.raw(`/dashboard/submissions/${ids.submission}`)).text();
    expect(page).toContain("خوب بود");
    expect(page).not.toContain("محرمانه");
    expect(page).not.toContain("کاربر judge");
    expect((await c.participant.call("GET", `/api/submissions/${ids.submission}`)).data.finalScore).toBeUndefined();
  });

  it("revokes access immediately when an account is disabled", async () => {
    expect((await root.call("PATCH", `/api/admin/users/${userId.judge}`, { isActive: false })).status).toBe(200);
    expect((await c.judge.call("GET", "/api/jury/assignments")).status).toBe(401);
  });
});

describe("content, homepage and audit", () => {
  const home = async () => (await anon.raw("/")).text();

  it("publishes featured news and ticker items, hides inactive ones, and escapes HTML", async () => {
    const image = await c.editor.upload("cover.png", PNG);
    expect(image.status, JSON.stringify(image.data)).toBe(200);
    expect((await anon.raw(`/api/media/${image.data.id}`)).status).toBe(200);
    const n = await c.editor.call("POST", "/api/admin/news", {
      title: "خبر ویژه آزمون", slug: "featured-test", summary: "<script>alert(1)</script>", body: "متن", status: "published", imageMediaId: image.data.id,
    });
    expect(n.status, JSON.stringify(n.data)).toBe(201);
    const f = await c.editor.call("POST", "/api/admin/featured", { newsId: n.data.id, sortOrder: 1, isActive: true });
    await c.editor.call("POST", "/api/admin/announcements", {
      title: "اطلاعیه نوار آزمون", body: "", showInTicker: true, isActive: true, priority: 1,
    });
    let html = await home();
    expect(html).toContain('aria-label="اخبار ویژه"');
    expect(html).toContain("اطلاعیه نوار آزمون");
    expect(html).toContain('aria-label="نوار خبر"');
    expect(html).not.toContain("<script>alert(1)</script>");
    await c.editor.call("PATCH", `/api/admin/featured/${f.data.id}`, { isActive: false });
    expect(await home()).not.toContain('aria-label="اخبار ویژه"');
    const xss = await c.editor.call("POST", "/api/admin/announcements", {
      title: "x", body: "", linkUrl: "javascript:alert(1)", showInTicker: true, isActive: true, priority: 0,
    });
    expect(xss.status).toBe(400);
  });

  it("applies admin settings to the public site", async () => {
    const current = (await root.call("GET", "/api/admin/settings")).data;
    expect((await root.call("PUT", "/api/admin/settings", { ...current, tickerEnabled: false, siteName: "نام تازه" })).status).toBe(200);
    const html = await home();
    expect(html).toContain("نام تازه");
    expect(html).not.toContain('aria-label="نوار خبر"');
  });

  it("treats injection attempts as plain text", async () => {
    const res = await root.call("GET", "/api/admin/users?q=" + encodeURIComponent("' OR 1=1; drop table users;--"));
    expect(res.data.total).toBe(0);
    expect((await sql("select count(*)::int n from users"))[0].n).toBeGreaterThan(5);
  });

  it("renders every public and admin page", async () => {
    for (const url of ["/", "/news", "/news/featured-test", "/festivals", "/festivals/test-fest", "/announcements", "/login", "/register", "/forgot"]) {
      expect((await new Client().raw(url)).status, url).toBe(200);
    }
    const admin = ["/admin", "/admin/submissions", `/admin/submissions/${ids.submission}`, "/admin/judges", "/admin/users", "/admin/settings", "/admin/audit",
      ...["festivals", "categories", "criteria", "news", "featured", "announcements", "pages", "provinces", "counties"].map((r) => `/admin/${r}`),
      "/dashboard", "/dashboard/submissions/new"];
    for (const url of admin) {
      const res = await root.raw(url);
      expect(res.status, url).toBe(200);
      expect(await res.text(), url).not.toContain("خطایی رخ داد");
    }
  });

  it("keeps an append-only audit trail", async () => {
    const actions = (await sql("select distinct action from audit_logs")).map((r) => r.action);
    for (const a of ["auth.login", "auth.login_failed", "submission.status", "assignment.create", "evaluation.submit", "evaluation.reopen", "user.update", "settings.update", "media.upload"]) {
      expect(actions).toContain(a);
    }
    await expect(sql("delete from audit_logs")).rejects.toThrow(/append-only/);
    await expect(sql("update audit_logs set action='x'")).rejects.toThrow(/append-only/);
  });

  it("sends security headers and logs no secrets", async () => {
    const res = await fetch(BASE + "/");
    expect(res.headers.get("content-security-policy")).toContain("object-src 'none'");
    expect(res.headers.get("x-powered-by")).toBeNull();
    expect(serverLog).not.toContain(ADMIN.password);
    expect(serverLog).not.toContain("test-key");
    expect(serverLog).not.toContain("unhandled api error");
  });
});
