import { describe, expect, it } from "vitest";
import { purchaseHistory, soldQty, stockHistory, unitProfit } from "./product-details";
import type { DB } from "./crm-logic";

const db = {
  customers: [], employees: [], products: [], defects: [],
  orders: [{ order_id: 1, order_date: "2026-01-02", status: "Paid", customer_id: 0, employee_id: 3, payment_method: "Cash", total_amount: 0 },
           { order_id: 2, order_date: "2026-01-03", status: "Cancelled", customer_id: 0, employee_id: 3, payment_method: "Cash", total_amount: 0 }],
  order_items: [{ order_item_id: 1, order_id: 1, product_id: 5, quantity: 2, unit_price: 10 }, { order_item_id: 2, order_id: 2, product_id: 5, quantity: 9, unit_price: 10 }],
  procurements: [{ procurement_id: 7, created_at: "2026-01-01", employee_id: 2, lines: [{ line_id: 1, product_id: 5, name: "x", image_url: "", quantity: 10, received: 8 }] }],
  stock_movements: [{ movement_id: 1, procurement_id: 7, line_id: 1, product_id: 5, previous_received: 0, received: 8, delta: 8, stock_before: 0, stock_after: 8, employee_id: 2, created_at: "2026-01-01" }],
} as unknown as DB;

describe("product details", () => {
  it("no profit without purchase cost", () => expect(unitProfit({ price: 100, cost_price: 0 })).toBeNull());
  it("profit and margin", () => expect(unitProfit({ price: 689990, cost_price: 520000 })).toEqual({ profit: 169990, margin: (169990 / 689990) * 100 }));
  it("sold counts only paid orders", () => expect(soldQty(db, 5)).toBe(2));
  it("purchase history from deliveries", () => expect(purchaseHistory(db, 5)).toEqual([{ procurement_id: 7, date: "2026-01-01", ordered: 10, received: 8, employee_id: 2 }]));
  it("stock history combines receipts and paid sales", () => expect(stockHistory(db, 5).map((e) => [e.kind, e.qty])).toEqual([["out", 2], ["in", 8]]));
});
