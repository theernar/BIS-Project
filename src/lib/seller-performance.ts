import { orderTotal, type DB } from "./crm-logic";
import { almatyParts } from "./opening-logic";
import { BONUS_THRESHOLD } from "./expense-logic";

export const DAILY_SELLER_PAY = 5000;

export function sellerMonths(db: DB, employeeId: number, currentMonth = almatyParts(new Date()).date.slice(0, 7)) {
  return [...new Set([
    currentMonth,
    ...db.orders.filter((o) => o.employee_id === employeeId).map((o) => o.order_date.slice(0, 7)),
    ...(db.store_openings ?? []).filter((o) => o.employee_id === employeeId).map((o) => o.date.slice(0, 7)),
  ])].sort().reverse();
}

/** Read-only derived earnings: unique closed seller/date pairs, never payment mutations. */
export function sellerPerformance(db: DB, employeeId: number, month: string) {
  const history = db.orders.filter((o) => o.employee_id === employeeId && o.order_date.slice(0, 7) === month)
    .sort((a, b) => b.order_date.localeCompare(a.order_date) || b.order_id - a.order_id);
  const paid = history.filter((o) => o.status === "Paid");
  const completed = (db.store_openings ?? []).filter((o) => o.employee_id === employeeId && o.date.slice(0, 7) === month && o.closed_at && o.close_time);
  const days = [...new Set(completed.map((o) => o.date))].sort().reverse().map((date) => {
    const sales = paid.filter((o) => o.order_date === date);
    return { date, sales, revenue: sales.reduce((sum, o) => sum + orderTotal(db, o.order_id), 0), sessions: completed.filter((o) => o.date === date) };
  });
  return {
    history,
    revenue: paid.reduce((sum, o) => sum + orderTotal(db, o.order_id), 0),
    days,
    earnings: days.length * DAILY_SELLER_PAY,
    bonuses: days.filter((d) => d.revenue > BONUS_THRESHOLD).length,
  };
}