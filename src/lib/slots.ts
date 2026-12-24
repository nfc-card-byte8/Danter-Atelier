/** Cálculo de huecos de cita. Todo va en hora local de Málaga: días «AAAA-MM-DD» y horas «HH:MM». */

export type Window = { weekday: number; startTime: string; endTime: string };
export type LocalMoment = { day: string; time: string };

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export function madridMoment(date: Date): LocalMoment {
  const text = date.toLocaleString("sv-SE", { timeZone: "Europe/Madrid" });
  return { day: text.slice(0, 10), time: text.slice(11, 16) };
}

export function addDays(day: string, amount: number) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

/** 1 = lunes … 7 = domingo */
export const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay() || 7;

export function slotsForDay(
  day: string,
  opts: {
    windows: Window[];
    slotMinutes: number;
    blocked: Set<string>;
    /** Horas ya ocupadas ese día. */
    taken: string[];
    earliest: LocalMoment;
    lastDay: string;
  },
): string[] {
  if (opts.blocked.has(day) || day < opts.earliest.day || day > opts.lastDay) return [];
  const taken = opts.taken.map(toMinutes);
  const slots = new Set<string>();
  for (const w of opts.windows) {
    if (w.weekday !== weekdayOf(day)) continue;
    const end = toMinutes(w.endTime);
    for (let m = toMinutes(w.startTime); m + opts.slotMinutes <= end; m += opts.slotMinutes) {
      const time = toTime(m);
      if (day === opts.earliest.day && time < opts.earliest.time) continue;
      // Una cita previa puede no coincidir con la cuadrícula si cambió la duración.
      if (taken.some((t) => Math.abs(t - m) < opts.slotMinutes)) continue;
      slots.add(time);
    }
  }
  return [...slots].sort();
}

/** Semanas (lunes a domingo) que cubren el mes «AAAA-MM». */
export function monthGrid(month: string): string[][] {
  const first = `${month}-01`;
  let day = addDays(first, 1 - weekdayOf(first));
  const weeks: string[][] = [];
  do {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
    day = addDays(day, 7);
  } while (day.startsWith(month));
  return weeks;
}

export function shiftMonth(month: string, amount: number) {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + amount);
  return date.toISOString().slice(0, 7);
}

export const monthLabel = (month: string) =>
  new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
