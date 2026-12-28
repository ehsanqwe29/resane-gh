/** Real-browser checks: forms hydrate and work under the CSP, and no page overflows horizontally. */
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ADMIN, BASE, Client, start, stop } from "../integration/harness";

let browser: Browser;
const errors: string[] = [];
const WIDTHS = [360, 768, 1280];
const SHOTS = "/tmp/shots";

beforeAll(async () => {
  await start();
  browser = await chromium.launch();
  mkdirSync(SHOTS, { recursive: true });
  // Content for layout checks, created through the real API in the throwaway test database.
  const admin = new Client();
  await admin.call("POST", "/api/auth/login", ADMIN);
  const day = 86400_000;
  const f = await admin.call("POST", "/api/admin/festivals", {
    title: "جشنواره ملی روایت ایران (محیط آزمون)", slug: "e2e", summary: "فراخوان آزمایشی برای بررسی چیدمان صفحات در اندازه‌های مختلف نمایشگر.",
    description: "متن", status: "published", submissionStart: new Date(Date.now() - day).toISOString(),
    submissionEnd: new Date(Date.now() + 30 * day).toISOString(), blindJudging: true,
  });
  await admin.call("POST", "/api/admin/categories", { festivalId: f.data.id, title: "عکس", description: "", allowedKinds: "image", maxFiles: 3 });
  const image = await admin.upload("hero.jpg", readFileSync("public/images/hero.jpg"));
  for (const i of [1, 2, 3]) {
    const n = await admin.call("POST", "/api/admin/news", {
      title: `خبر آزمایشی شماره ${i} درباره برگزاری آیین گشایش جشنواره`, slug: `e2e-${i}`, summary: "خلاصه خبر برای بررسی چیدمان کارت‌ها و اسلایدر.",
      body: "متن خبر", status: "published", imageMediaId: i === 1 ? image.data.id : null,
    });
    await admin.call("POST", "/api/admin/featured", { newsId: n.data.id, sortOrder: i, isActive: true });
    await admin.call("POST", "/api/admin/announcements", { title: `اطلاعیه آزمایشی ${i}: مهلت ارسال آثار`, body: "متن", showInTicker: true, isActive: true, priority: i });
  }
});

afterAll(async () => {
  await browser?.close();
  await stop();
});

async function newPage(width: number): Promise<Page> {
  const context = await browser.newContext({ viewport: { width, height: 800 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return page;
}

async function visit(page: Page, url: string, width: number, shot?: string) {
  await page.goto(BASE + url, { waitUntil: "networkidle" });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `${url} @${width}px overflows`).toBeLessThanOrEqual(0);
  if (shot) await page.screenshot({ path: `${SHOTS}/${shot}-${width}.jpg`, type: "jpeg", quality: 70, fullPage: true });
}

describe("browser", () => {
  it.each(WIDTHS)("public pages fit at %ipx", async (width) => {
    const page = await newPage(width);
    for (const url of ["/", "/news", "/festivals", "/festivals/e2e", "/announcements", "/login", "/register"]) {
      await visit(page, url, width, url === "/" ? "home" : undefined);
    }
    expect(await page.locator("html").getAttribute("dir")).toBe("rtl");
    await page.context().close();
  });

  it("slider controls and mobile menu work", async () => {
    const page = await newPage(360);
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "اسلاید 2" }).click();
    expect(await page.getByRole("button", { name: "اسلاید 2" }).getAttribute("aria-current")).toBe("true");

    // Open the mobile menu: the dialog appears and page scroll locks.
    const menuButton = page.getByRole("button", { name: "باز کردن منو" });
    const dialog = page.getByRole("dialog", { name: "منو" });
    await menuButton.click();
    expect(await dialog.isVisible()).toBe(true);
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");

    // Escape closes the menu and restores scroll.
    await page.keyboard.press("Escape");
    expect(await dialog.isVisible()).toBe(false);
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");

    // Tapping the overlay closes the menu.
    await menuButton.click();
    expect(await dialog.isVisible()).toBe(true);
    await page.mouse.click(180, 780);
    expect(await dialog.isVisible()).toBe(false);

    // Picking a link navigates and the menu closes automatically.
    await menuButton.click();
    await page.getByRole("navigation", { name: "موبایل" }).getByRole("link", { name: "اخبار" }).click();
    await page.waitForURL("**/news");
    expect(await dialog.isVisible()).toBe(false);
    await page.context().close();
  });

  it("completes login, submission and upload through the UI", async () => {
    const page = await newPage(1280);
    await page.goto(BASE + "/login", { waitUntil: "networkidle" });
    await page.fill("#mobile", ADMIN.mobile);
    await page.fill("#password", ADMIN.password);
    await page.getByRole("button", { name: "ورود", exact: true }).click();
    await page.waitForURL("**/admin");
    await page.goto(BASE + "/dashboard/submissions/new", { waitUntil: "networkidle" });
    await page.selectOption("#f-categoryId", { index: 1 });
    await page.fill("#f-title", "اثر ارسالی از مرورگر");
    await page.selectOption("#f-provinceId", { index: 1 });
    await page.selectOption("#f-countyId", { index: 1 });
    await page.getByRole("button", { name: "ذخیره و ادامه" }).click();
    await page.waitForURL(/submissions\/\d+$/);
    writeFileSync("/tmp/e2e.png", Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), Buffer.alloc(100)]));
    await page.setInputFiles("#upload", "/tmp/e2e.png");
    await page.getByText("e2e.png", { exact: true }).waitFor();
    await page.getByRole("button", { name: "ارسال برای بررسی" }).click();
    await page.getByRole("button", { name: "برای تأیید دوباره بزنید" }).click();
    await page.getByText("ارسال‌شده").first().waitFor();
    await page.context().close();
  });

  it("creates content through the admin form", async () => {
    const page = await newPage(1280);
    await page.goto(BASE + "/login", { waitUntil: "networkidle" });
    await page.fill("#mobile", ADMIN.mobile);
    await page.fill("#password", ADMIN.password);
    await page.getByRole("button", { name: "ورود", exact: true }).click();
    await page.waitForURL("**/admin");
    await page.goto(BASE + "/admin/announcements", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "+ افزودن مورد جدید" }).click();
    await page.fill("#f-title", "ثبت از فرم مدیریت");
    await page.getByRole("button", { name: "ذخیره", exact: true }).click();
    await page.getByRole("cell", { name: "ثبت از فرم مدیریت" }).waitFor();
    await page.context().close();
  });

  it.each(WIDTHS)("signed-in pages fit at %ipx", async (width) => {
    const page = await newPage(width);
    const client = new Client();
    await client.call("POST", "/api/auth/login", ADMIN);
    await page.context().addCookies([{ name: "sid", value: client.cookie.slice(4), url: BASE }]);
    const pages = ["/dashboard", "/dashboard/submissions/1", "/dashboard/submissions/new", "/admin", "/admin/submissions", "/admin/submissions/1",
      "/admin/news", "/admin/festivals", "/admin/users", "/admin/judges", "/admin/settings", "/admin/audit", "/jury"];
    for (const url of pages) await visit(page, url, width, ["/admin", "/admin/users"].includes(url) ? url.replaceAll("/", "_") : undefined);
    await page.context().close();
  });

  it("logs no browser errors (including CSP violations)", () => {
    expect(errors).toEqual([]);
  });
});
