import { describe, expect, it } from "vitest";
import { seed } from "./crm-seed";
import { addOpening, almatyParts, openingStats, type StoreOpening } from "./opening-logic";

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
    expect(openingStats(db, "2026-11")).toEqual({ average: "09:30", earliest: "09:00", latest: "10:00", days: 2 });
    expect(openingStats(db, "2026-09")).toBeNull();
  });
});
