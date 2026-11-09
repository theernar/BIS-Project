import { describe, expect, it } from "vitest";
import { projectedProcurementStock } from "./procurement-preview";

describe("temporary order quantity", () => {
  it("shows 15 for 10 in stock and 5 requested", () => {
    expect(projectedProcurementStock(10, 5)).toBe(15);
  });
  it("recalculates when requested quantity decreases", () => {
    expect(projectedProcurementStock(10, 2)).toBe(12);
    expect(projectedProcurementStock(10, 0)).toBe(10);
  });
});