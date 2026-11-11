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
