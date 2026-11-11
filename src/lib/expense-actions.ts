import { addOpening, type StoreOpening, closeOpening } from "./opening-logic";
import { getDB, setDB } from "./crm-store";
import { offlineSaleError } from "./pwa-policy";
import { removeExpense, upsertExpense, type Expense } from "./expense-logic";

export function saveExpense(v: Omit<Expense, "expense_id">, id?: number): string | null {
  const offline = offlineSaleError();
  if (offline) return offline;
  const r = upsertExpense(getDB(), v, id);
  if ("error" in r) return r.error;
  setDB(r.db);
  return null;
}

export function deleteExpense(id: number): string | null {
  const offline = offlineSaleError();
  if (offline) return offline;
  setDB(removeExpense(getDB(), id));
  return null;
}

export function recordStoreOpening(rec: StoreOpening) {
  setDB(addOpening(getDB(), rec));
}

export function recordStoreClosing(openingId: string) {
  setDB(closeOpening(getDB(), openingId, new Date()));
}
