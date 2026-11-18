import { orderTotal, type DB } from './crm-logic';
import { almatyParts, type StoreOpening } from './opening-logic';
export function closingTotals(db: DB, opening: StoreOpening, at: Date) {
  const month = almatyParts(at).date.slice(0, 7);
  const paid = db.orders.filter(o => o.status === 'Paid');
  return {
    daily: paid.filter(o => o.employee_id === opening.employee_id && o.order_date === opening.date).reduce((sum, o) => sum + orderTotal(db, o.order_id), 0),
    monthly: paid.filter(o => o.order_date.startsWith(month)).reduce((sum, o) => sum + orderTotal(db, o.order_id), 0),
  };
}
export const canRegisterPush = (role: string) => role === 'admin' || role === 'executive' || role === 'seller';
