import { describe, it, expect } from "vitest";
import { orderTotal, setOrderStatus, validateItem, todaySales, storeToday } from "./crm-logic";
import { seed } from "./crm-seed";

describe("order rules", () => {
  it("calculates order total from items", () => {
    expect(orderTotal(seed, 2)).toBe(3 * 575000 + 3 * 155000);
  });
  it("deducts stock when marked Paid", () => {
    const r = setOrderStatus(seed, 3, "Paid");
    if ("error" in r) throw new Error(r.error);
    expect(r.db.products.find((p) => p.product_id === 2)!.stock_qty).toBe(6);
  });
  it("restores stock when a Paid order is cancelled", () => {
    const r = setOrderStatus(seed, 1, "Cancelled");
    if ("error" in r) throw new Error(r.error);
    expect(r.db.products.find((p) => p.product_id === 1)!.stock_qty).toBe(52);
  });
  it("rejects payment with insufficient stock", () => {
    const db = { ...seed, order_items: [...seed.order_items, { order_item_id: 99, order_id: 3, product_id: 5, quantity: 50, unit_price: 12000 }] };
    expect("error" in setOrderStatus(db, 3, "Paid")).toBe(true);
  });
  it("rejects an item exceeding stock", () => {
    expect(validateItem(seed, { order_id: 3, product_id: 5, quantity: 6, unit_price: 12000 })).toMatch(/жеткіліксіз/);
  });
});

import { completeSale, finance, setOrderStatus as sos } from "./crm-logic";
const sale = { product_id: 4, quantity: 3, customer_id: 1, employee_id: 1, unit_price: 15000, payment_method: "Kaspi" as const, sale_date: "2026-10-30" };

describe("sales", () => {
  it("records sales without a customer after customer management is removed", () => {
    const { customer_id: _customer, ...input } = sale;
    const result = completeSale({ ...seed, customers: [] }, input);
    if ("error" in result) throw new Error(result.error);
    expect(orderTotal(result.db, result.order_id)).toBe(45000);
    expect(result.db.products.find((p) => p.product_id === 4)?.stock_qty).toBe(117);
  });
  it("completing a sale deducts stock and adds revenue", () => {
    const r = completeSale(seed, sale);
    if ("error" in r) throw new Error(r.error);
    expect(r.db.products.find((p) => p.product_id === 4)!.stock_qty).toBe(117);
    expect(finance(r.db, "2026-10-30").totalRevenue).toBe(finance(seed, "2026-10-30").totalRevenue + 45000);
    expect(r.db.orders.find((o) => o.order_id === r.order_id)!.total_amount).toBe(45000);
  });
  it("blocks a sale larger than stock", () => {
    expect("error" in completeSale(seed, { ...sale, product_id: 5, quantity: 6 })).toBe(true);
  });
  it("refunding restores stock and removes revenue", () => {
    const r = completeSale(seed, sale);
    if ("error" in r) throw new Error(r.error);
    const back = sos(r.db, r.order_id, "Refunded");
    if ("error" in back) throw new Error(back.error);
    expect(back.db.products.find((p) => p.product_id === 4)!.stock_qty).toBe(120);
    expect(finance(back.db).totalRevenue).toBe(finance(seed).totalRevenue);
  });
  it("editing a sale re-applies stock for the new quantity", () => {
    const r = completeSale(seed, sale);
    if ("error" in r) throw new Error(r.error);
    const e = completeSale(r.db, { ...sale, quantity: 10 }, r.order_id);
    if ("error" in e) throw new Error(e.error);
    expect(e.db.products.find((p) => p.product_id === 4)!.stock_qty).toBe(110);
  });
});

describe("today's dashboard sales", () => {
  it("includes only completed transactions from the current day", () => {
    const db = { ...seed, orders: seed.orders.map((o) => ({ ...o, order_date: o.order_id === 1 || o.order_id === 3 ? "2026-11-09" : "2026-11-08" })) };
    expect(todaySales(db, "2026-11-09").transactions.map((o) => o.order_id)).toEqual([1]);
  });
  it("sums every line once for each of today's sales", () => {
    const first = completeSale(seed, { ...sale, sale_date: "2026-11-09" });
    if ("error" in first) throw new Error(first.error);
    const second = completeSale(first.db, { ...sale, quantity: 2, sale_date: "2026-11-09" });
    if ("error" in second) throw new Error(second.error);
    expect(todaySales(second.db, "2026-11-09").total).toBe(75000);
  });
  it("returns zero when there are no sales today", () => {
    expect(todaySales(seed, "2099-01-01").total).toBe(0);
    expect(todaySales(seed, "2099-01-01").transactions).toEqual([]);
  });
  it("uses the store's Asia/Almaty date, not UTC or the device's zone", () => {
    expect(storeToday(new Date("2026-11-08T19:15:00Z"))).toBe("2026-11-09"); // 00:15 in Almaty, still the 8th in UTC
    expect(storeToday(new Date("2026-11-09T18:30:00Z"))).toBe("2026-11-09"); // 23:30 in Almaty
    expect(storeToday(new Date("2026-11-30T20:00:00Z")).slice(0, 7)).toBe("2026-12"); // new month starts at local midnight
  });
});

import { registerDefect, defectLoss, monthStats } from "./crm-logic";
describe("defects", () => {
  it("removes defective units from stock and computes loss = cost × qty", () => {
    const r = registerDefect(seed, { product_id: 1, quantity: 3, reason: "Broken leg", employee_id: 1, reported_date: "2026-10-30" });
    if ("error" in r) throw new Error(r.error);
    expect(r.db.products.find((p) => p.product_id === 1)!.stock_qty).toBe(39);
    const defect = r.db.defects[0];
    if (!defect) throw new Error("Defect missing");
    expect(defectLoss(defect)).toBe(3 * 62000);
  });
  it("rejects more defective units than in stock", () => {
    expect("error" in registerDefect(seed, { product_id: 2, quantity: 9, reason: "x", employee_id: 1, reported_date: "2026-10-30" })).toBe(true);
  });
  it("does not count defects as revenue", () => {
    const order = seed.orders[0];
    if (!order) throw new Error("Sample order missing");
    const m = order.order_date.slice(0, 7);
    const r = registerDefect(seed, { product_id: 1, quantity: 1, reason: "x", employee_id: 1, reported_date: m + "-01" });
    if ("error" in r) throw new Error(r.error);
    expect(monthStats(r.db, m).revenue).toBe(monthStats(seed, m).revenue);
  });
});

describe("cash register sales", () => {
  it("accepts all three cash-register payment methods", () => {
    for (const m of ["Kaspi", "Halyk", "Cash"] as const) {
      const r = completeSale(seed, { ...sale, payment_method: m });
      if ("error" in r) throw new Error(`${m}: ${r.error}`);
      expect(r.db.orders.find((o) => o.order_id === r.order_id)?.payment_method).toBe(m);
    }
  });
  it("stores the cash-register seller name on the order", () => {
    const r = completeSale(seed, { ...sale, seller_name: "Айгерім Серікқызы" });
    if ("error" in r) throw new Error(r.error);
    expect(r.db.orders.find((o) => o.order_id === r.order_id)?.seller_name).toBe("Айгерім Серікқызы");
  });
  it("rejects a payment method outside the cash register list", () => {
    const r = completeSale(seed, { ...sale, payment_method: "Card" as never });
    expect("error" in r).toBe(true);
  });
});

import { isLowStock as _low, isOutOfStock as _out } from "./crm-logic";
describe("stock status", () => {
  const p = (stock_qty: number) => ({ stock_qty }) as Parameters<typeof _low>[0];
  it("0 units is out of stock only", () => { expect(_out(p(0))).toBe(true); expect(_low(p(0))).toBe(false); });
  it("1..9 units is low stock", () => { expect(_low(p(1))).toBe(true); expect(_low(p(9))).toBe(true); expect(_out(p(5))).toBe(false); });
  it("10+ units is in stock", () => { expect(_low(p(10))).toBe(false); expect(_out(p(10))).toBe(false); });
});
