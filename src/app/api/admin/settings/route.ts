import { db } from "@/db";
import { systemSettings } from "@/db/schema";
import { readJson, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { getSettings, siteSettingsSchema } from "@/lib/settings";

export const GET = route({ permission: "settings.manage" }, async () => getSettings());

export const PUT = route({ permission: "settings.manage" }, async ({ req, user, ip }) => {
  const value = await readJson(req, siteSettingsSchema);
  await db
    .insert(systemSettings)
    .values({ key: "site", value, updatedBy: user.id })
    .onConflictDoUpdate({ target: systemSettings.key, set: { value, updatedBy: user.id, updatedAt: new Date() } });
  await audit({ actorId: user.id, action: "settings.update", entityType: "settings", entityId: "site", ip });
});
