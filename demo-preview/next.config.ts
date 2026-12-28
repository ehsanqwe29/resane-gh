import path from "node:path";
import type { NextConfig } from "next";

const demoRoot = path.resolve(__dirname);

const nextConfig: NextConfig = {
  // ریشه را explicitly به demo-preview محدود می‌کند تا فایل‌های پروژه اصلی وارد build نشوند.
  turbopack: { root: demoRoot },
  outputFileTracingRoot: demoRoot,
  // نسخه نمایشی مستقل: بدون CSP سخت‌گیرانه تا روی هر سرویس رایگان (Vercel و…) اجرا شود.
  // هیچ متغیر محیطی/راز در این فایل نیست.
};

export default nextConfig;
