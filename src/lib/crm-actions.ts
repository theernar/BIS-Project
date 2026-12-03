import { getDB, setDB } from "./crm-store";
import { offlineSaleError } from "./pwa-policy";
import { completeSale, setOrderStatus, type SaleInput } from "./crm-logic";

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
