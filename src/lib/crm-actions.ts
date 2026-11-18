import { t } from "./i18n-core";
import { getDB, setDB } from "./crm-store";
import { offlineSaleError } from "./pwa-policy";
import { completeSale, nextId, setOrderStatus, type OrderStatus, type PaymentMethod, type SaleInput } from "./crm-logic";

export function saveOrder(v: { order_date: string; status: OrderStatus; customer_id?: number; employee_id: number; payment_method: PaymentMethod | null }, id?: number): string | null {
  const offline = offlineSaleError();
  if (offline) return offline;
  let d = getDB();
  if (!d.employees.some((e) => e.employee_id === v.employee_id)) return t("Бар қызметкерді таңдаңыз");
  const orderId = id ?? nextId(d.orders, "order_id");
  const base = { order_date: v.order_date, customer_id: v.customer_id ?? d.orders.find((o) => o.order_id === id)?.customer_id ?? 0, employee_id: v.employee_id, payment_method: v.payment_method };
  d = id
    ? { ...d, orders: d.orders.map((o) => (o.order_id === id ? { ...o, ...base } : o)) }
    : { ...d, orders: [...d.orders, { order_id: orderId, status: "New" as const, total_amount: 0, ...base }] };
  const r = setOrderStatus(d, orderId, v.status);
  if ("error" in r) {
    if (!id) return t("Төленген сатуды «Сатулар» бөлімінде тіркеңіз");
    return r.error;
  }
  setDB(r.db);
  return null;
}

export function deleteOrder(id: number): string | null {
  const offline = offlineSaleError();
  if (offline) return offline;
  let d = getDB();
  const o = d.orders.find((o) => o.order_id === id);
  if (o?.status === "Paid") {
    const r = setOrderStatus(d, id, "Cancelled");
    if ("db" in r) d = r.db;
  }
  setDB({ ...d, orders: d.orders.filter((o) => o.order_id !== id), order_items: d.order_items.filter((i) => i.order_id !== id) });
  return null;
}

export function recordSale(s: SaleInput, editOrderId?: number): string | null {
  const offline = offlineSaleError();
  if (offline) return offline;
  const r = completeSale(getDB(), s, editOrderId);
  if ("error" in r) return r.error;
  setDB(r.db);
  return null;
}

export function changeSaleStatus(orderId: number, status: "Cancelled" | "Refunded"): string | null {
  const offline = offlineSaleError();
  if (offline) return offline;
  const r = setOrderStatus(getDB(), orderId, status);
  if ("error" in r) return r.error;
  setDB(r.db);
  return null;
}
