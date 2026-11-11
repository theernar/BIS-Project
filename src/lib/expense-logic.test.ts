import { describe, expect, it } from "vitest";
import { seed } from "./crm-seed";
import { withTotals, type DB } from "./crm-logic";
import { bestSellerReport, monthReport, previousMonth, removeExpense, upsertExpense } from "./expense-logic";

const base = (): DB => withTotals({ ...seed, expenses: [] });

describe("expense reports", () => {
  it("previous calendar month, incl. January rollover", () => {
    expect(previousMonth(new Date(2026, 10, 11))).toBe("2026-10");
    expect(previousMonth(new Date(2026, 0, 31))).toBe("2025-12");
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
