/*
 * تست مرورگر Demo — بعد از npx playwright install chromium اجرا شود.
 * DEMO_URL=http://localhost:3000 node scripts/browser-smoke.mjs
 * برای محیط بدون مرورگر می‌توان CHROMIUM_EXECUTABLE_PATH را به binary داد.
 */
import { chromium } from "playwright";

const base = (process.env.DEMO_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
const executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || undefined;
const browser = await chromium.launch({ executablePath, headless: true, args: executablePath ? ["--no-sandbox"] : [] });
let failures = 0;
let checks = 0;

function check(name, ok, detail = "") {
  checks += 1;
  if (ok) console.log(`✓ ${name}`);
  else {
    failures += 1;
    console.error(`✗ ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function audit(context, path, label) {
  const page = await context.newPage();
  const errors = [];
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(`console: ${msg.text()}`); });
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  const response = await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(250);
  const metrics = await page.evaluate(() => ({
    dir: document.documentElement.dir,
    lang: document.documentElement.lang,
    font: getComputedStyle(document.body).fontFamily,
    width: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  check(`${label} ${path} HTTP 200`, response?.status() === 200, String(response?.status()));
  check(`${label} ${path} RTL/fa`, metrics.dir === "rtl" && metrics.lang === "fa", JSON.stringify(metrics));
  check(`${label} ${path} Vazirmatn`, metrics.font.includes("Vazirmatn"), metrics.font);
  check(`${label} ${path} no horizontal overflow`, metrics.scrollWidth <= metrics.width + 1, `${metrics.scrollWidth}/${metrics.width}`);
  check(`${label} ${path} no console/runtime errors`, errors.length === 0, errors.join(" | "));
  await page.close();
}

for (const [label, viewport] of [
  ["desktop", { width: 1440, height: 900 }],
  ["mobile", { width: 390, height: 844 }],
  ["tablet", { width: 820, height: 1180 }],
]) {
  const context = await browser.newContext({ viewport });
  for (const path of ["/", "/login", "/festivals", "/news"]) await audit(context, path, label);
  await context.close();
}

const participant = await browser.newContext({ viewport: { width: 390, height: 844 } });
const loginPage = await participant.newPage();
const participantErrors = [];
loginPage.on("console", (msg) => { if (msg.type() === "error") participantErrors.push(msg.text()); });
loginPage.on("pageerror", (err) => participantErrors.push(err.message));
await loginPage.goto(base + "/login", { waitUntil: "networkidle" });
await loginPage.getByRole("button", { name: "شرکت‌کننده", exact: true }).click();
await loginPage.getByRole("button", { name: "ورود", exact: true }).click();
await loginPage.waitForURL("**/dashboard");
check("ورود واقعی فرم شرکت‌کننده در موبایل", loginPage.url().endsWith("/dashboard"), loginPage.url());
await audit(participant, "/dashboard", "mobile-authenticated");
await loginPage.goto(base + "/dashboard/submissions/new", { waitUntil: "networkidle" });
await loginPage.locator("#f-categoryId").selectOption("1");
await loginPage.locator("#f-title").fill("اثر فرم مرورگر (ساختگی)");
await loginPage.locator("#f-province").selectOption("تهران");
await loginPage.locator("#f-county").selectOption("تهران");
await loginPage.locator("#f-description").fill("این اثر از طریق فرم واقعی مرورگر ساخته شده است.");
await loginPage.locator("#demo-files").setInputFiles({ name: "demo-note.txt", mimeType: "text/plain", buffer: Buffer.from("demo") });
await loginPage.getByRole("button", { name: "ذخیره پیش‌نویس نمایشی", exact: true }).click();
await loginPage.waitForURL(/\/dashboard\/submissions\/\d+$/);
check("ارسال اثر از طریق فرم واقعی مرورگر", /\/dashboard\/submissions\/\d+$/.test(loginPage.url()), loginPage.url());
check("فرم شرکت‌کننده بدون خطای runtime", participantErrors.length === 0, participantErrors.join(" | "));
await participant.close();

const judge = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const judgePage = await judge.newPage();
const judgeErrors = [];
judgePage.on("console", (msg) => { if (msg.type() === "error") judgeErrors.push(msg.text()); });
judgePage.on("pageerror", (err) => judgeErrors.push(err.message));
await judgePage.goto(base + "/login", { waitUntil: "networkidle" });
await judgePage.getByRole("button", { name: "داور", exact: true }).click();
await judgePage.getByRole("button", { name: "ورود", exact: true }).click();
await judgePage.waitForURL("**/dashboard");
await judgePage.goto(base + "/jury/1", { waitUntil: "networkidle" });
await judgePage.locator("#c-1").fill("10");
await judgePage.getByRole("button", { name: "ذخیره پیش‌نویس", exact: true }).click();
await judgePage.waitForFunction(() => document.body.innerText.includes("پیش‌نویس ذخیره شد"));
check("ذخیره پیش‌نویس داوری از طریق فرم واقعی", true);
check("فرم داوری بدون خطای runtime", judgeErrors.length === 0, judgeErrors.join(" | "));
await judge.close();

const admin = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const adminLogin = await admin.newPage();
await adminLogin.goto(base + "/login", { waitUntil: "networkidle" });
await adminLogin.getByRole("button", { name: "مدیر", exact: true }).click();
await adminLogin.getByRole("button", { name: "ورود", exact: true }).click();
await adminLogin.waitForURL("**/dashboard");
await audit(admin, "/admin", "desktop-authenticated");
await admin.close();

await browser.close();
console.log(`\n${checks - failures}/${checks} browser checks passed; ${failures} failed.`);
if (failures) process.exitCode = 1;
