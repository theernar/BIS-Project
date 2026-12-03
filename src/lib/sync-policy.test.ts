import { describe, expect, it } from "vitest";
import { authorizeChanges, redactForRole, rowsToCheck, type ChangeSet, type Existing, type Row } from "./sync-policy";

const ME = 2;
const OTHER = 3;
const map = (key: string, rows: Row[]) => new Map(rows.map((r) => [Number(r[key]), r]));
const existing = (e: Partial<Record<keyof Existing, Row[]>> = {}): Existing => ({
  orders: map("order_id", e.orders ?? [{ order_id: 1, employee_id: ME }, { order_id: 2, employee_id: OTHER }]),
  order_items: map("order_item_id", e.order_items ?? [{ order_item_id: 10, order_id: 1 }, { order_item_id: 20, order_id: 2 }]),
  products: map("product_id", e.products ?? [{ product_id: 5, cost_price: 700, supplier_name: "TechDistrib", stock_qty: 9 }]),
  defects: map("defect_id", e.defects ?? [{ defect_id: 7, product_id: 5, cost_price: 650 }]),
});
const change = (table: string, upsert: Row[] = [], del: (string | number)[] = []): ChangeSet => ({ [table]: { upsert, delete: del } });
const seller = (c: ChangeSet, e = existing()) => authorizeChanges("seller", ME, c, e);

describe("redactForRole", () => {
  const db = {
    products: [{ product_id: 5, name: "Case", cost_price: 700, supplier_name: "TechDistrib", price: 1000 }],
    defects: [{ defect_id: 7, cost_price: 650, quantity: 1 }],
    expenses: [{ expense_id: 1, amount: 50000 }],
    customers: [{ customer_id: 1 }],
    orders: [{ order_id: 1 }],
  };
  it("hides cost prices, suppliers, expenses and customers from sellers", () => {
    const r = redactForRole("seller", db);
    expect(r.products[0]).toEqual({ product_id: 5, name: "Case", price: 1000 });
    expect(r.defects[0]).toEqual({ defect_id: 7, quantity: 1 });
    expect(r.expenses).toEqual([]);
    expect(r.customers).toEqual([]);
    expect(r.orders).toEqual(db.orders);
  });
  it("gives managers everything", () => {
    expect(redactForRole("admin", db)).toBe(db);
    expect(redactForRole("executive", db)).toBe(db);
  });
});

describe("authorizeChanges for sellers", () => {
  it("lets a seller record and edit their own sale", () => {
    const c: ChangeSet = { ...change("orders", [{ order_id: 3, employee_id: ME }]), ...change("order_items", [{ order_item_id: 30, order_id: 3 }], [10]) };
    expect(seller(c)).toEqual(c);
  });
  it("rejects changing another seller's sale or its lines", () => {
    expect(() => seller(change("orders", [{ order_id: 2, employee_id: OTHER, status: "Cancelled" }]))).toThrow();
    expect(() => seller(change("orders", [{ order_id: 2, employee_id: ME }]))).toThrow(); // taking it over
    expect(() => seller(change("orders", [{ order_id: 4, employee_id: OTHER }]))).toThrow(); // new sale in someone else's name
    expect(() => seller(change("order_items", [{ order_item_id: 20, order_id: 2, quantity: 99 }]))).toThrow();
    expect(() => seller(change("order_items", [], [20]))).toThrow();
    expect(() => seller(change("order_items", [{ order_item_id: 40, order_id: 999 }]))).toThrow(); // unknown order
  });
  it("rejects deleting sales, procurements and stock history", () => {
    expect(() => seller(change("orders", [], [1]))).toThrow();
    expect(() => seller(change("procurements", [], [1]))).toThrow();
    expect(() => seller(change("stock_movements", [], [1]))).toThrow();
  });
  it("rejects expenses and customers entirely", () => {
    expect(() => seller(change("expenses", [{ expense_id: 1, amount: 1 }]))).toThrow();
    expect(() => seller(change("customers", [], [1]))).toThrow();
  });
  it("keeps the stored cost price and supplier when a seller changes a product", () => {
    const r = seller(change("products", [{ product_id: 5, cost_price: 0, supplier_name: "", stock_qty: 8 }]));
    expect(r["products"]?.upsert[0]).toEqual({ product_id: 5, cost_price: 700, supplier_name: "TechDistrib", stock_qty: 8 });
    const created = seller(change("products", [{ product_id: 6, cost_price: 123, supplier_name: "x" }]));
    expect(created["products"]?.upsert[0]).toEqual({ product_id: 6, cost_price: 0, supplier_name: "" });
  });
  it("takes a defect's cost price from the database, not the browser", () => {
    const r = seller(change("defects", [{ defect_id: 8, product_id: 5, cost_price: 0 }, { defect_id: 7, product_id: 5, cost_price: 1 }]));
    expect(r["defects"]?.upsert.map((d) => d["cost_price"])).toEqual([700, 650]);
  });
  it("leaves managers' changes untouched", () => {
    const c = change("orders", [], [1, 2]);
    expect(authorizeChanges("admin", 1, c, existing())).toBe(c);
  });
});

describe("rowsToCheck", () => {
  it("collects every row id the checks need", () => {
    const c: ChangeSet = {
      ...change("orders", [{ order_id: 3 }]),
      ...change("order_items", [{ order_item_id: 30, order_id: 1 }], [20]),
      ...change("defects", [{ defect_id: 8, product_id: 5 }]),
    };
    expect(rowsToCheck(c)).toEqual({ orders: [3, 1], order_items: [30, 20], products: [5], defects: [8] });
  });
});
