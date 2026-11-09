import { describe, expect, it } from "vitest";
import { seed } from "./crm-seed";
import { createProcurement, procurementSummary, receiveProcurement } from "./procurement-logic";

const date = "2026-11-09T12:07:00.000Z";
function groupDB() {
  const r = createProcurement(seed, [{ product_id: 1, quantity: 10 }, { product_id: 2, quantity: 4 }], 1, date);
  if ("error" in r) throw new Error(r.error);
  return r.db;
}
function received(db: ReturnType<typeof groupDB>, line: number, quantity: number) {
  const r = receiveProcurement(db, 1, line, quantity, 1, date);
  if ("error" in r) throw new Error(r.error);
  return r.db;
}
describe("procurement inventory rules", () => {
  it("creates one dated group with multiple exact catalog models without increasing stock", () => {
    const db = groupDB();
    expect(db.procurements?.[0]).toMatchObject({ created_at: date, lines: [{ name: "Office Chair Pro", quantity: 10, received: 0 }, { name: "Standing Desk", quantity: 4, received: 0 }] });
    expect(db.products[0]?.stock_qty).toBe(42);
    expect(db.orders).toEqual(seed.orders);
  });
  it("partial deliveries independently add actual received units", () => {
    const db = received(groupDB(), 1, 3);
    expect(db.products[0]?.stock_qty).toBe(45);
    expect(db.products[1]?.stock_qty).toBe(8);
    const group = db.procurements?.[0];
    if (!group) throw new Error("Missing group");
    expect(procurementSummary(group)).toMatchObject({ status: "partial", received: 3, units: 14 });
  });
  it("saving the same cumulative total never increases stock twice", () => {
    const first = received(groupDB(), 1, 3);
    const second = received(first, 1, 3);
    expect(second.products[0]?.stock_qty).toBe(45);
    expect(second.stock_movements).toHaveLength(1);
  });
  it("corrections and full/zero toggles apply only differences", () => {
    let db = received(groupDB(), 1, 3);
    db = received(db, 1, 10);
    expect(db.products[0]?.stock_qty).toBe(52);
    db = received(db, 1, 2);
    expect(db.products[0]?.stock_qty).toBe(44);
    db = received(db, 1, 0);
    expect(db.products[0]?.stock_qty).toBe(42);
    expect(db.stock_movements?.map((m) => m.delta)).toEqual([3, 7, -8, -2]);
  });
  it("derives fully delivered only after every line is received", () => {
    const db = received(received(groupDB(), 1, 10), 2, 4);
    const group = db.procurements?.[0];
    if (!group) throw new Error("Missing group");
    expect(procurementSummary(group)).toMatchObject({ status: "delivered", progress: 100 });
  });
  it("rejects negative, fractional and over-ordered received quantities", () => {
    for (const qty of [-1, 1.5, 11]) expect(receiveProcurement(groupDB(), 1, 1, qty, 1, date)).toHaveProperty("error");
  });
  it("rejects corrections that would make remaining stock negative", () => {
    const db = received(groupDB(), 1, 10);
    const sold = { ...db, products: db.products.map((p) => p.product_id === 1 ? { ...p, stock_qty: 2 } : p) };
    expect(receiveProcurement(sold, 1, 1, 0, 1, date)).toHaveProperty("error");
    expect(sold.products[0]?.stock_qty).toBe(2);
  });
  it("new models use supplied names/images and enter the catalog with zero stock", () => {
    const r = createProcurement(seed, [{ name: "Logitech MX Master 3S", image_url: "https://example.com/mx-master-3s.jpg", quantity: 5 }], 1, date);
    if ("error" in r) throw new Error(r.error);
    expect(r.db.products.at(-1)).toMatchObject({ name: "Logitech MX Master 3S", image_url: "https://example.com/mx-master-3s.jpg", stock_qty: 0, supplier_name: "", description: "" });
  });
  it("requires a specific supplied model and image for new products", () => {
    expect(createProcurement(seed, [{ name: "", quantity: 2 }], 1, date)).toHaveProperty("error");
    expect(createProcurement(seed, [{ name: "Logitech MX Master 3S", quantity: 2 }], 1, date)).toHaveProperty("error");
  });
  it("rejects duplicate models and invalid ordered quantities atomically", () => {
    expect(createProcurement(seed, [{ product_id: 1, quantity: 2 }, { product_id: 1, quantity: 3 }], 1, date)).toHaveProperty("error");
    expect(createProcurement(seed, [{ product_id: 1, quantity: 0 }], 1, date)).toHaveProperty("error");
    expect(seed.procurements).toBeUndefined();
  });
  it("records before/after inventory and the employee for each change", () => {
    const db = received(groupDB(), 1, 3);
    expect(db.stock_movements?.[0]).toMatchObject({ product_id: 1, employee_id: 1, previous_received: 0, received: 3, delta: 3, stock_before: 42, stock_after: 45, created_at: date });
  });
});