import { describe, expect, it } from "vitest";
import type { DB, Order } from "./crm-logic";
import { sellerMonths, sellerPerformance } from "./seller-performance";

const sale = (id: number, date: string, total: number, employee = 1, status: Order["status"] = "Paid"): Order => ({ order_id: id, order_date: date, total_amount: total, employee_id: employee, customer_id: 1, status, payment_method: "Cash" });
function fixture(): DB {
  return { customers: [], employees: [], products: [], order_items: [50000, 30000, 20001, 900000, 70000, 12000, 99999].map((amount, i) => ({ order_item_id: i + 1, order_id: i + 1, product_id: 1, quantity: 1, unit_price: amount })), defects: [], orders: [sale(1, "2026-11-01", 50000), sale(2, "2026-11-02", 30000), sale(3, "2026-11-02", 20001), sale(4, "2026-11-02", 900000, 2), sale(5, "2026-11-03", 70000), sale(6, "2026-10-01", 12000), sale(7, "2026-11-02", 99999, 1, "Refunded")], store_openings: [
    ...["2026-11-01", "2026-11-02", "2026-11-02", "2026-10-01"].map((date, i) => ({ opening_id: String(i), employee_id: 1, full_name: "Seller", date, time: "09:00:00", opened_at: `${date}T04:00:00Z`, close_time: "18:00:00", closed_at: `${date}T13:00:00Z` })),
    { opening_id: "open", employee_id: 1, full_name: "Seller", date: "2026-11-03", time: "09:00:00", opened_at: "2026-11-03T04:00:00Z" },
    { opening_id: "other", employee_id: 2, full_name: "Other", date: "2026-11-04", time: "09:00:00", opened_at: "2026-11-04T04:00:00Z", close_time: "18:00:00", closed_at: "2026-11-04T13:00:00Z" },
  ] };
}
describe("personal monthly performance", () => {
  it("pays 5,000 per unique completed day, excluding open and other sellers' sessions", () => {
    const stats = sellerPerformance(fixture(), 1, "2026-11");
    expect(stats.days.length).toBe(2);
    expect(stats.earnings).toBe(10000);
  });
  it("counts only totals strictly above 50,000 once per completed day", () => {
    const stats = sellerPerformance(fixture(), 1, "2026-11");
    expect(stats.bonuses).toBe(1);
    expect(stats.days.map((d) => d.revenue)).toEqual([50001, 50000]);
  });
  it("uses only personal Paid sales in the selected month", () => {
    expect(sellerPerformance(fixture(), 1, "2026-11").revenue).toBe(170001);
    expect(sellerPerformance(fixture(), 1, "2026-10").earnings).toBe(5000);
    expect(sellerPerformance(fixture(), 1, "2026-10").revenue).toBe(12000);
  });
  it("repeated records and refresh calculations do not add earnings or bonuses", () => {
    const db = fixture();
    const first = db.store_openings?.[0];
    if (first) db.store_openings?.push({ ...first });
    expect(sellerPerformance(db, 1, "2026-11").earnings).toBe(10000);
    expect(sellerPerformance(db, 1, "2026-11").bonuses).toBe(1);
  });
  it("offers the current month and personal record months only", () => {
    const db = fixture();
    db.orders.push(sale(10, "2025-01-01", 500, 2));
    expect(sellerMonths(db, 1, "2026-12")).toEqual(["2026-12", "2026-11", "2026-10"]);
  });
});