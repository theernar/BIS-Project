import { describe, it, expect } from "vitest";
import { orderTotal, setOrderStatus, validateItem } from "./crm-logic";
import { seed } from "./crm-seed";

describe("order rules", () => {
  it("calculates order total from items", () => {
    expect(orderTotal(seed, 2)).toBe(3 * 1150 + 3 * 310);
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
    const db = { ...seed, order_items: [...seed.order_items, { order_item_id: 99, order_id: 3, product_id: 5, quantity: 50, unit_price: 24 }] };
    expect("error" in setOrderStatus(db, 3, "Paid")).toBe(true);
  });
  it("rejects an item exceeding stock", () => {
    expect(validateItem(seed, { order_id: 3, product_id: 5, quantity: 6, unit_price: 24 })).toMatch(/Insufficient/);
  });
});
