import "server-only";
import { cache } from "react";
import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { defaultSettings, type Settings } from "./settings-defaults";

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await getDb().select().from(settings);
  const result: Settings = { ...defaultSettings };
  for (const { key, value } of rows) {
    if (key in defaultSettings) result[key as keyof Settings] = value;
  }
  return result;
});

export async function saveSettings(values: Partial<Settings>) {
  await getDb().transaction(async (tx) => {
    for (const [key, value] of Object.entries(values)) {
      await tx
        .insert(settings)
        .values({ key, value })
        .onConflictDoUpdate({ target: settings.key, set: { value } });
    }
  });
}

export function whatsappLink(settings: Settings, message: string) {
  const number = settings.whatsapp.replace(/\D/g, "");
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
}
