/*
 * تست دود (smoke) نسخه نمایشی — فقط با fetch و بدون دیتابیس/سرویس بیرونی.
 * اجرا: DEMO_URL=http://localhost:3000 node scripts/smoke-test.mjs
 */
const base = (process.env.DEMO_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
let cookie = "";
let failures = 0;
let checks = 0;

function check(name, condition, detail = "") {
  checks += 1;
  if (condition) console.log(`✓ ${name}`);
  else {
    failures += 1;
    console.error(`✗ ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function call(path, { method = "GET", body, expected } = {}) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  if (body !== undefined) headers["content-type"] = "application/json";
  const res = await fetch(base + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) {
    const pair = setCookie.split(";")[0];
    cookie = pair.endsWith("=") ? "" : pair;
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* HTML pages are expected. */ }
  if (expected !== undefined) check(`${method} ${path} → ${expected}`, res.status === expected, `دریافتی: ${res.status}`);
  return { status: res.status, text, json, location: res.headers.get("location") };
}

async function login(mobile, password) {
  return call("/api/auth/login", { method: "POST", body: { mobile, password } });
}

async function logout() {
  await call("/api/auth/logout", { method: "POST" });
  cookie = "";
}

console.log(`Demo smoke test: ${base}`);
for (const path of ["/", "/festivals", "/festivals/photo-festival", "/news", "/news/photo-festival-open", "/announcements", "/pages/about", "/login", "/register", "/forgot"]) {
  await call(path, { expected: 200 });
}
await call("/route-that-does-not-exist", { expected: 404 });

let r = await login("09120000004", "wrong-password");
check("ورود با رمز اشتباه رد می‌شود", r.status === 401);
r = await login("09120000004", "user123");
check("ورود شرکت‌کننده آزمایشی", r.status === 200 && r.json?.redirect === "/dashboard");
await call("/dashboard", { expected: 200 });
await call("/dashboard/submissions/new", { expected: 200 });
await call("/dashboard/submissions/101", { expected: 200 });
r = await call("/api/admin/news", { method: "POST", body: { title: "باید رد شود" } });
check("کاربر شرکت‌کننده نمی‌تواند API مدیریت را فراخوانی کند", r.status === 403);

r = await call("/api/submissions", { method: "POST", body: {
  categoryId: 1,
  title: "اثر آزمون دود (ساختگی)",
  province: "تهران",
  county: "تهران",
  description: "این اثر فقط برای تست Demo ساخته شده است.",
  files: [{ name: "demo.jpg", size: 1024, kind: "image" }],
} });
check("ساخت پیش‌نویس نمایشی", r.status === 200 && Number.isInteger(r.json?.id), JSON.stringify(r.json));
const newId = r.json?.id;
if (newId) {
  await call(`/dashboard/submissions/${newId}`, { expected: 200 });
  await call(`/api/submissions/${newId}`, { method: "PATCH", body: { title: "اثر آزمون دود — ویرایش‌شده" }, expected: 200 });
  await call(`/api/submissions/${newId}/transition`, { method: "POST", body: { to: "submitted" }, expected: 200 });
}
await logout();
r = await call("/dashboard");
check("صفحه محافظت‌شده بعد از خروج هدایت می‌شود", [307, 308].includes(r.status) && r.location === "/login", `${r.status} ${r.location ?? ""}`);

r = await login("09120000003", "judge123");
check("ورود داور آزمایشی", r.status === 200);
await call("/jury", { expected: 200 });
await call("/jury/1", { expected: 200 });
r = await call("/api/jury/assignments/1", { method: "PUT", body: { scores: { 1: 10, 2: 15, 3: 12 }, comment: "یادداشت آزمایشی", feedback: "بازخورد آزمایشی", submit: false } });
check("ذخیره پیش‌نویس داوری نمایشی", r.status === 200);
await logout();

r = await login("09120000001", "admin123");
check("ورود مدیر ارشد آزمایشی", r.status === 200);
for (const path of ["/admin", "/admin/submissions", "/admin/submissions/105", "/admin/festivals", "/admin/news", "/admin/announcements", "/admin/pages", "/admin/users", "/admin/categories", "/admin/criteria", "/admin/featured", "/admin/provinces", "/admin/counties", "/admin/judges", "/admin/settings", "/admin/audit"]) {
  await call(path, { expected: 200 });
}
r = await call("/api/admin/news", { method: "POST", body: { title: "خبر آزمون دود (ساختگی)", slug: "smoke-news", summary: "ساختگی", body: "ساختگی", status: "draft" } });
check("مدیر می‌تواند داده نمایشی ایجاد کند", r.status === 200);
const adminCookie = cookie;
cookie = "";
r = await call("/api/admin/news", { method: "POST", body: { title: "بدون نشست" } });
check("API مدیریت بدون نشست رد می‌شود", r.status === 401 || r.status === 403);
cookie = adminCookie;
await logout();

console.log(`\n${checks - failures}/${checks} بررسی موفق؛ ${failures} خطا.`);
if (failures) process.exitCode = 1;
