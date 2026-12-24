import "server-only";
import { and, between, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { appointments, availability, blockedDays } from "@/db/schema";
import { getSettings } from "./settings";
import { addDays, madridMoment, slotsForDay } from "./slots";

/** Horas libres de cada día entre `from` y `to` (incluidos). */
export async function freeSlots(from: string, to: string): Promise<Record<string, string[]>> {
  const db = getDb();
  const [settings, windows, blocked, busy] = await Promise.all([
    getSettings(),
    db.select().from(availability),
    db.select().from(blockedDays),
    db
      .select({ day: appointments.day, time: appointments.time })
      .from(appointments)
      .where(and(between(appointments.day, from, to), ne(appointments.status, "cancelled"))),
  ]);
  const now = Date.now();
  const earliest = madridMoment(new Date(now + Number(settings.bookingNoticeHours) * 3_600_000));
  const lastDay = addDays(madridMoment(new Date(now)).day, Number(settings.bookingDaysAhead));
  const blockedSet = new Set(blocked.map((b) => b.day));
  const result: Record<string, string[]> = {};
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const slots = slotsForDay(day, {
      windows,
      slotMinutes: Number(settings.slotMinutes),
      blocked: blockedSet,
      taken: busy.filter((b) => b.day === day).map((b) => b.time),
      earliest,
      lastDay,
    });
    if (slots.length) result[day] = slots;
  }
  return result;
}
