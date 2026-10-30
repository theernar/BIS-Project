export type Customer = { customer_id: number; company_name: string; email: string; city: string };
export type Employee = { employee_id: number; full_name: string; position: string; email: string };
export type Product = { product_id: number; name: string; category: string; price: number; stock_qty: number };
export type OrderStatus = "New" | "Processing" | "Paid" | "Cancelled";
export const ORDER_STATUSES: OrderStatus[] = ["New", "Processing", "Paid", "Cancelled"];
export type Order = { order_id: number; order_date: string; status: OrderStatus; customer_id: number; employee_id: number };
export type OrderItem = { order_item_id: number; order_id: number; product_id: number; quantity: number; unit_price: number };

export type DB = {
  customers: Customer[];
  employees: Employee[];
  products: Product[];
  orders: Order[];
  order_items: OrderItem[];
};

export const LOW_STOCK_THRESHOLD = 10;

export const orderTotal = (db: DB, orderId: number) =>
  db.order_items.filter((i) => i.order_id === orderId).reduce((s, i) => s + i.quantity * i.unit_price, 0);

export const inventoryValue = (db: DB) => db.products.reduce((s, p) => s + p.price * p.stock_qty, 0);

export const isLowStock = (p: Product) => p.stock_qty < LOW_STOCK_THRESHOLD;

/** Quantity per product required by an order. */
const needs = (db: DB, orderId: number) => {
  const m = new Map<number, number>();
  for (const i of db.order_items.filter((i) => i.order_id === orderId))
    m.set(i.product_id, (m.get(i.product_id) ?? 0) + i.quantity);
  return m;
};

/** Returns an error message if stock can't cover the order, else null. */
export function checkStock(db: DB, orderId: number): string | null {
  for (const [pid, qty] of needs(db, orderId)) {
    const p = db.products.find((p) => p.product_id === pid);
    if (!p) return `Product #${pid} no longer exists`;
    if (p.stock_qty < qty) return `Insufficient stock for "${p.name}": need ${qty}, have ${p.stock_qty}`;
  }
  return null;
}

/** Changes order status. Deducts stock when becoming Paid, restores it when leaving Paid. */
export function setOrderStatus(db: DB, orderId: number, status: OrderStatus): { db: DB } | { error: string } {
  const order = db.orders.find((o) => o.order_id === orderId);
  if (!order) return { error: "Order not found" };
  const wasPaid = order.status === "Paid";
  const willPay = status === "Paid";
  let products = db.products;
  if (willPay && !wasPaid) {
    if (!db.order_items.some((i) => i.order_id === orderId)) return { error: "Add at least one product before marking as Paid" };
    const err = checkStock(db, orderId);
    if (err) return { error: err };
    const n = needs(db, orderId);
    products = products.map((p) => (n.has(p.product_id) ? { ...p, stock_qty: p.stock_qty - n.get(p.product_id)! } : p));
  } else if (wasPaid && !willPay) {
    const n = needs(db, orderId);
    products = products.map((p) => (n.has(p.product_id) ? { ...p, stock_qty: p.stock_qty + n.get(p.product_id)! } : p));
  }
  return {
    db: { ...db, products, orders: db.orders.map((o) => (o.order_id === orderId ? { ...o, status } : o)) },
  };
}

/** Validates adding/editing an order item against current stock. */
export function validateItem(db: DB, item: Omit<OrderItem, "order_item_id">, editingId?: number): string | null {
  const order = db.orders.find((o) => o.order_id === item.order_id);
  if (!order) return "Select an existing order";
  if (order.status === "Paid" || order.status === "Cancelled") return `Cannot change items of a ${order.status} order`;
  const p = db.products.find((p) => p.product_id === item.product_id);
  if (!p) return "Select an existing product";
  if (!(item.quantity > 0) || !Number.isInteger(item.quantity)) return "Quantity must be a positive whole number";
  if (!(item.unit_price >= 0)) return "Unit price must be 0 or more";
  const already = db.order_items
    .filter((i) => i.order_id === item.order_id && i.product_id === item.product_id && i.order_item_id !== editingId)
    .reduce((s, i) => s + i.quantity, 0);
  if (already + item.quantity > p.stock_qty)
    return `Insufficient stock for "${p.name}": only ${p.stock_qty} available`;
  return null;
}

export const nextId = <T,>(rows: T[], key: keyof T) =>
  rows.reduce((m, r) => Math.max(m, Number(r[key])), 0) + 1;

export const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n);
