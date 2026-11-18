import type { DB, Product } from "./crm-logic";

export type StockEvent = { date: string; kind: "in" | "out"; qty: number; after: number | null; employee_id: number; ref: string };
export type PurchaseEvent = { procurement_id: number; date: string; ordered: number; received: number; employee_id: number };

/** Gross profit per unit; null when purchase cost is missing so profit is never invented. */
export function unitProfit(p: Pick<Product, "price" | "cost_price">): { profit: number; margin: number } | null {
  if (!(p.cost_price > 0) || !(p.price >= 0)) return null;
  const profit = p.price - p.cost_price;
  return { profit, margin: p.price > 0 ? (profit / p.price) * 100 : 0 };
}

export function soldQty(db: DB, productId: number): number {
  const paid = new Set(db.orders.filter((o) => o.status === "Paid").map((o) => o.order_id));
  return db.order_items.filter((i) => i.product_id === productId && paid.has(i.order_id)).reduce((s, i) => s + i.quantity, 0);
}

export function purchaseHistory(db: DB, productId: number): PurchaseEvent[] {
  const out: PurchaseEvent[] = [];
  for (const g of db.procurements ?? []) for (const l of g.lines) if (l.product_id === productId)
    out.push({ procurement_id: g.procurement_id, date: g.created_at, ordered: l.quantity, received: l.received, employee_id: g.employee_id });
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

/** Real stock movements: delivery receipts (with before/after) and paid sales. */
export function stockHistory(db: DB, productId: number): StockEvent[] {
  const ev: StockEvent[] = (db.stock_movements ?? []).filter((m) => m.product_id === productId && m.delta !== 0).map((m) => ({
    date: m.created_at, kind: m.delta > 0 ? "in" : "out", qty: Math.abs(m.delta), after: m.stock_after, employee_id: m.employee_id, ref: `#${m.procurement_id}`,
  }));
  const orders = new Map(db.orders.filter((o) => o.status === "Paid").map((o) => [o.order_id, o]));
  for (const i of db.order_items) {
    const o = orders.get(i.order_id);
    if (i.product_id === productId && o) ev.push({ date: o.order_date, kind: "out", qty: i.quantity, after: null, employee_id: o.employee_id, ref: `#${o.order_id}` });
  }
  for (const d of db.defects) if (d.product_id === productId) ev.push({ date: d.reported_date, kind: "out", qty: d.quantity, after: null, employee_id: d.employee_id, ref: d.reason });
  return ev.sort((a, b) => b.date.localeCompare(a.date));
}
