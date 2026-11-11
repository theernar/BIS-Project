import { describe, expect, it } from "vitest";
import { seed } from "./crm-seed";
import { addOpening, closeOpening, almatyParts, openingStats, type StoreOpening } from "./opening-logic";

const rec = (id: string, date: string, time: string): StoreOpening => ({ opening_id: id, employee_id: 1, full_name: "A", date, time, opened_at: `${date}T${time}Z` });

describe("store openings", () => {
  it("uses Asia/Almaty time", () => {
    expect(almatyParts(new Date("2026-11-11T03:30:00Z"))).toEqual({ date: "2026-11-11", time: "08:30:00" });
  });
  it("ignores duplicate session ids", () => {
    let db = addOpening(seed, rec("s1", "2026-11-02", "09:00:00"));
    db = addOpening(db, rec("s1", "2026-11-02", "09:00:00"));
    expect(db.store_openings).toHaveLength(1);
  });
  it("average, earliest, latest over opened days of selected month only", () => {
    let db = seed;
    for (const r of [rec("a", "2026-11-02", "09:00:00"), rec("b", "2026-11-03", "10:00:00"), rec("c", "2026-11-03", "12:00:00"), rec("d", "2026-10-30", "07:00:00")]) db = addOpening(db, r);
    expect(openingStats(db, "2026-11")).toMatchObject({ average: "09:30", earliest: { time: "09:00" }, latest: { time: "10:00" }, earliestClose: null, days: 2 });
    expect(openingStats(db, "2026-09")).toBeNull();
  });
  it("records closing once on the same session and finds earliest close", () => {
    let db = addOpening(seed, { ...rec("a", "2026-11-02", "09:00:00"), full_name: "Aigerim" });
    db = addOpening(db, { ...rec("b", "2026-11-03", "09:30:00"), full_name: "Dana" });
    db = closeOpening(db, "a", new Date("2026-11-02T15:00:00Z")); // 20:00 Almaty
    db = closeOpening(db, "b", new Date("2026-11-03T13:00:00Z")); // 18:00
    db = closeOpening(db, "b", new Date("2026-11-03T16:00:00Z")); // ignored
    expect(openingStats(db, "2026-11")?.earliestClose).toEqual({ time: "18:00", name: "Dana" });
    expect(db.store_openings?.find((o) => o.opening_id === "a")?.close_time).toBe("20:00:00");
  });
});
