import { describe, expect, it } from "vitest";
import { ageFrom } from "./staff-logic";
describe("ageFrom", () => {
  it("counts full years only", () => {
    expect(ageFrom("2000-11-19", new Date(2026, 10, 18))).toBe(25);
    expect(ageFrom("2000-11-18", new Date(2026, 10, 18))).toBe(26);
  });
});
