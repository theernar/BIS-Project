import { describe, expect, it } from "vitest";
import { seed } from "./crm-seed";
import { withTotals, type DB } from "./crm-logic";
import { availableMonths, bestSellerReport, monthDefects, monthReport, previousMonth, removeExpense, upsertExpense } from "./expense-logic";

const base = (): DB => withTotals({ ...seed, expenses: [] });

describe("expense reports", () => {
  it("previous calendar month, incl. January rollover", () => {
    expect(previousMonth("2026-11-11")).toBe("2026-10");
    expect(previousMonth("2026-01-31")).toBe("2025-12");
    expect(previousMonth("2026-10-01")).toBe("2026-09");
  });
  it("net profit = turnover − expenses of the same month; edits/deletes update it", () => {
    let db = base();
    const month = "2026-10";
    const r1 = upsertExpense(db, { title: "Жалдау", description: "", category: "Жалдау", amount: 100000, expense_date: "2026-10-05" });
    if ("error" in r1) throw new Error(r1.error);
    db = r1.db;
    const other = upsertExpense(db, { title: "Келесі ай", description: "", category: "Басқа", amount: 5000, expense_date: "2026-11-01" });
    if ("error" in other) throw new Error(other.error);
    db = other.db;
    const t = monthReport(db, month).turnover;
    expect(monthReport(db, month).totalExpenses).toBe(100000);
    expect(monthReport(db, month).netProfit).toBe(t - 100000);
    const id = db.expenses![0]!.expense_id;
    const r2 = upsertExpense(db, { title: "Жалдау", description: "", category: "Жалдау", amount: 80000, expense_date: "2026-10-05" }, id);
    if ("error" in r2) throw new Error(r2.error);
    expect(monthReport(r2.db, month).totalExpenses).toBe(80000);
    expect(monthReport(removeExpense(r2.db, id), month).totalExpenses).toBe(0);
  });
  it("rejects non-positive amounts", () => {
    expect(upsertExpense(base(), { title: "X", description: "", category: "Басқа", amount: 0, expense_date: "2026-10-01" })).toHaveProperty("error");
  });
  it("monthDefects returns only defects reported in the selected month", () => {
    const db = base();
    const d: DB = { ...db, defects: [
      { defect_id: 1, product_id: 1, quantity: 2, reason: "a", cost_price: 100, employee_id: 1, reported_date: "2026-10-05" },
      { defect_id: 2, product_id: 1, quantity: 3, reason: "b", cost_price: 100, employee_id: 1, reported_date: "2026-11-01" },
    ] };
    expect(monthDefects(d, "2026-10").map((x) => x.defect_id)).toEqual([1]);
    expect(monthDefects(d, "2026-11").map((x) => x.defect_id)).toEqual([2]);
    expect(monthDefects(d, "2026-09")).toEqual([]);
  });
  it("availableMonths collects months from orders, defects and expenses, newest first, and always includes the previous month", () => {
    const db = base();
    const d: DB = { ...db,
      orders: [{ order_id: 1, order_date: "2026-08-12", status: "Paid", customer_id: 0, employee_id: 1, payment_method: "Cash", total_amount: 0 }],
      defects: [{ defect_id: 1, product_id: 1, quantity: 1, reason: "a", cost_price: 100, employee_id: 1, reported_date: "2026-10-05" }],
      expenses: [{ expense_id: 1, title: "t", description: "", category: "Басқа", amount: 1, expense_date: "2026-09-20" }],
    };
    const months = availableMonths(d);
    expect(months).toContain("2026-08");
    expect(months).toContain("2026-09");
    expect(months).toContain("2026-10");
    expect(months).toContain(previousMonth());
    expect([...months].sort().reverse()).toEqual(months);
  });
  it("best seller ignores cancelled/refunded sales", () => {
    const db = base();
    const mk = (id: number, emp: number, status: "Paid" | "Refunded", amt: number) => ({ order_id: id, order_date: "2026-10-03", status, customer_id: 0, employee_id: emp, payment_method: "Cash" as const, total_amount: amt });
    const d: DB = withTotals({ ...db, orders: [mk(900, 1, "Paid", 0), mk(901, 2, "Refunded", 0)], order_items: [
      { order_item_id: 1, order_id: 900, product_id: db.products[0]!.product_id, quantity: 1, unit_price: 1000 },
      { order_item_id: 2, order_id: 901, product_id: db.products[0]!.product_id, quantity: 9, unit_price: 1000 },
    ] });
    const r = bestSellerReport(d, "2026-10");
    expect(r?.employee_id).toBe(1);
    expect(r?.revenue).toBe(1000);
    expect(r?.count).toBe(1);
    expect(monthReport(d, "2026-10").turnover).toBe(1000);
  });
});
