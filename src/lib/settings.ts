import { eq } from "drizzle-orm";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/db";
import { systemSettings } from "@/db/schema";

const text = (max: number) => z.string().trim().max(max);

export const siteSettingsSchema = z.object({
  siteName: text(80).min(2),
  tagline: text(160),
  heroTitle: text(160).min(2),
  heroText: text(600),
  tickerEnabled: z.boolean(),
  tickerSeconds: z.number().int().min(10).max(300),
  sliderSeconds: z.number().int().min(3).max(60),
  contactEmail: text(120),
  contactPhone: text(60),
  address: text(300),
  footerText: text(300),
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "سامانه جشنواره",
  tagline: "فراخوان، ارسال اثر و داوری در یک سامانه",
  heroTitle: "صدای خلاقیت از سراسر ایران",
  heroText: "آثار خود را در حوزه عکس، فیلم، صدا و نوشتار ارسال کنید و روند بررسی و داوری را لحظه به لحظه دنبال کنید.",
  tickerEnabled: true,
  tickerSeconds: 40,
  sliderSeconds: 6,
  contactEmail: "",
  contactPhone: "",
  address: "",
  footerText: "تمامی حقوق محفوظ است.",
};

export const getSettings = cache(async (): Promise<SiteSettings> => {
  const [row] = await db.select().from(systemSettings).where(eq(systemSettings.key, "site"));
  return { ...DEFAULT_SETTINGS, ...((row?.value as Partial<SiteSettings>) ?? {}) };
});
