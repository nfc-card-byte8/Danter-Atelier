import { describe, expect, it } from "vitest";
import { addDays, madridMoment, monthGrid, slotsForDay, weekdayOf } from "../src/lib/slots";

const base = {
  windows: [
    { weekday: 1, startTime: "10:00", endTime: "13:30" },
    { weekday: 1, startTime: "16:00", endTime: "18:00" },
  ],
  slotMinutes: 60,
  blocked: new Set<string>(),
  taken: [] as string[],
  earliest: { day: "2026-12-24", time: "12:00" },
  lastDay: "2027-02-28",
};
const monday = "2026-12-28";

describe("slotsForDay", () => {
  it("reparte las franjas y descarta la que no cabe entera", () => {
    expect(slotsForDay(monday, base)).toEqual(["10:00", "11:00", "12:00", "16:00", "17:00"]);
  });
  it("no ofrece días sin horario, cerrados o fuera de agenda", () => {
    expect(slotsForDay("2026-12-29", base)).toEqual([]);
    expect(slotsForDay(monday, { ...base, blocked: new Set([monday]) })).toEqual([]);
    expect(slotsForDay(monday, { ...base, lastDay: "2026-12-27" })).toEqual([]);
    expect(slotsForDay("2026-12-21", base)).toEqual([]);
  });
  it("respeta la antelación mínima el primer día", () => {
    expect(slotsForDay(monday, { ...base, earliest: { day: monday, time: "11:30" } })).toEqual(["12:00", "16:00", "17:00"]);
  });
  it("quita las horas ocupadas, también las que se solapan a medias", () => {
    expect(slotsForDay(monday, { ...base, taken: ["10:30", "17:00"] })).toEqual(["12:00", "16:00"]);
  });
});

describe("fechas", () => {
  it("usa la hora de Málaga en invierno y en verano", () => {
    expect(madridMoment(new Date("2026-12-24T23:30:00Z"))).toEqual({ day: "2026-12-25", time: "00:30" });
    expect(madridMoment(new Date("2026-07-01T10:00:00Z"))).toEqual({ day: "2026-07-01", time: "12:00" });
  });
  it("empieza la semana en lunes y cubre todo el mes", () => {
    expect(weekdayOf("2026-12-27")).toBe(7);
    const grid = monthGrid("2027-02");
    expect(grid[0][0]).toBe("2027-02-01");
    expect(grid).toHaveLength(4);
    expect(monthGrid("2026-12").flat()).toContain("2026-12-31");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
