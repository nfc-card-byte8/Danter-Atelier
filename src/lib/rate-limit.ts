import "server-only";
import { lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

/** Devuelve true si aún se permite la acción. */
export async function allow(key: string, max: number, minutes: number) {
  const db = getDb();
  const resetsAt = new Date(Date.now() + minutes * 60_000);
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetsAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetsAt} < now() then 1 else ${rateLimits.count} + 1 end`,
        resetsAt: sql`case when ${rateLimits.resetsAt} < now() then excluded.resets_at else ${rateLimits.resetsAt} end`,
      },
    })
    .returning();
  if (row.count === 1) await db.delete(rateLimits).where(lt(rateLimits.resetsAt, new Date()));
  return row.count <= max;
}

/** Vercel sobrescribe x-forwarded-for con la IP real del visitante. */
export async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
