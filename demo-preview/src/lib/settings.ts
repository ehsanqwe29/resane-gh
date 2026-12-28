/**
 * نسخه نمایشی — تنظیمات ساختگی در حافظه؛ هیچ اتصال یا فایل تنظیماتی بیرونی.
 */

export type SiteSettings = {
  siteName: string;
  tagline: string;
  heroTitle: string;
  heroText: string;
  tickerEnabled: boolean;
  tickerSeconds: number;
  sliderSeconds: number;
  contactEmail: string;
  contactPhone: string;
  address: string;
  footerText: string;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "رسانه ۱۲",
  tagline: "سامانه جشنواره‌ها و فراخوان‌های رسانه‌ای",
  heroTitle: "جشنواره‌های رسانه‌ای؛ جایی برای دیده‌شدن آثار شما",
  heroText:
    "در رسانه ۱۲ آثار خود را در جشنواره‌های معتبر ثبت کنید، داوری شفاف را تجربه کنید و در مسیر انتشار و دیده‌شدن قدم بردارید.",
  tickerEnabled: true,
  tickerSeconds: 30,
  sliderSeconds: 6,
  contactEmail: "info@example.com",
  contactPhone: "۰۲۱-۹۱۰۰۱۲۳۴",
  address: "تهران، خیابان انقلاب، پلاک ۱۲",
  footerText: "نسخه نمایشی — تمام اطلاعات ساختگی است.",
};

const globalSettings = globalThis as unknown as { __resane12DemoSettings?: SiteSettings };

export function getSettings(): SiteSettings {
  if (!globalSettings.__resane12DemoSettings) {
    globalSettings.__resane12DemoSettings = { ...DEFAULT_SETTINGS };
  }
  return globalSettings.__resane12DemoSettings;
}

export function updateSettings(patch: Partial<SiteSettings>): SiteSettings {
  const current = getSettings();
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) (current as unknown as Record<string, unknown>)[key] = value;
  }
  return current;
}
