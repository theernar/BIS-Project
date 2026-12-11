import { t } from "./i18n-core";
import { monthStats, storeToday, nextId, orderTotal, type DB, type Defect } from "./crm-logic";

export type Expense = {
  expense_id: number;
  title: string;
  description: string;
  category: string;
  amount: number;
  expense_date: string;
};
export const EXPENSE_CATEGORIES = [
  "Жалдау",
  "Коммуналдық",
  "Жалақы",
  "Тауар сатып алу",
  "Жеткізу",
  "Жарнама",
  "Шаруашылық",
  "Басқа",
];

/** Daily-sales thresholds stated on the login page (bonus / bonus + dinner). */
export const BONUS_THRESHOLD = 50000;
export const DINNER_THRESHOLD = 70000;

/** Previous calendar month (YYYY-MM) of a store date, by default today in Asia/Almaty. */
export function previousMonth(today = storeToday()) {
  const [y = 0, m = 1] = today.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

/** Display-only sample expenses: [day of month, title, description, category, amount]. */
const DEMO_EXPENSE_ROWS: [number, string, string, string, number][] = [
  [1, "Аренда склада", "Подсобное помещение", "Жалдау", 45000],
  [2, "Банковская комиссия", "Обслуживание терминала", "Басқа", 5200],
  [3, "Электричество", "Счёт за месяц", "Коммуналдық", 14200],
  [3, "Интернет и связь", "Тариф магазина", "Коммуналдық", 9900],
  [4, "Печать ценников", "Ценники и наклейки", "Жарнама", 4800],
  [5, "Вода и уборка", "Вывоз мусора, вода", "Коммуналдық", 6500],
  [6, "Закуп чехлов", "Партия чехлов у поставщика", "Тауар сатып алу", 85000],
  [6, "Доставка товара", "Такси/курьер от поставщика", "Жеткізу", 7500],
  [7, "Хозтовары", "Салфетки, моющие средства", "Шаруашылық", 3600],
  [8, "Реклама в Instagram", "Таргет на неделю", "Жарнама", 25000],
  [10, "Закуп зарядок", "Кабели и адаптеры", "Тауар сатып алу", 52000],
  [15, "Аванс продавцу", "Аванс за первую половину месяца", "Жалақы", 60000],
];

/** Demo rows have negative ids, are never stored or synced, and cover only the current and previous month. */
export const isDemoExpense = (e: Expense) => e.expense_id < 0;

export function demoExpenses(month: string, today = storeToday()): Expense[] {
  const current = today.slice(0, 7);
  if (month !== current && month !== previousMonth(today)) return [];
  const maxDay = month === current ? Number(today.slice(8, 10)) : 31;
  const base = month === current ? -100 : -200;
  return DEMO_EXPENSE_ROWS.map(([day, title, description, category, amount], i) => ({
    expense_id: base - i,
    title,
    description,
    category,
    amount,
    expense_date: `${month}-${String(Math.min(day, maxDay)).padStart(2, "0")}`,
  }));
}

export const monthExpenses = (db: DB, month: string) =>
  [
    ...(db.expenses ?? []).filter((e) => e.expense_date.slice(0, 7) === month),
    ...demoExpenses(month),
  ].sort((a, b) => a.expense_date.localeCompare(b.expense_date));

/** Defect records of a month, by reported date. */
export const monthDefects = (db: DB, month: string): Defect[] =>
  db.defects
    .filter((d) => d.reported_date.slice(0, 7) === month)
    .sort((a, b) => a.reported_date.localeCompare(b.reported_date));

/** Every month present in sales, expenses or defects, newest first; always includes the previous month. */
export function availableMonths(db: DB): string[] {
  const set = new Set<string>([previousMonth()]);
  for (const o of db.orders) set.add(o.order_date.slice(0, 7));
  for (const d of db.defects) set.add(d.reported_date.slice(0, 7));
  for (const e of db.expenses ?? []) set.add(e.expense_date.slice(0, 7));
  for (const o of db.store_openings ?? []) set.add(o.date.slice(0, 7));
  return [...set].sort().reverse();
}

export const expensesTotal = (rows: Expense[]) => rows.reduce((s, e) => s + e.amount, 0);

export function validateExpense(v: Omit<Expense, "expense_id">): string | null {
  if (!v.title.trim()) return t("Шығын атауын енгізіңіз");
  if (!v.category) return t("Санатты таңдаңыз");
  if (!Number.isFinite(v.amount) || v.amount <= 0) return t("Сома оң сан болуы керек");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.expense_date)) return t("Күнді таңдаңыз");
  return null;
}

export function upsertExpense(
  db: DB,
  v: Omit<Expense, "expense_id">,
  id?: number,
): { db: DB } | { error: string } {
  const err = validateExpense(v);
  if (err) return { error: err };
  const list = db.expenses ?? [];
  const row = { ...v, title: v.title.trim(), description: v.description.trim() };
  return {
    db: {
      ...db,
      expenses: id
        ? list.map((e) => (e.expense_id === id ? { ...row, expense_id: id } : e))
        : [...list, { ...row, expense_id: nextId(list, "expense_id") }],
    },
  };
}

export const removeExpense = (db: DB, id: number): DB => ({
  ...db,
  expenses: (db.expenses ?? []).filter((e) => e.expense_id !== id),
});

/** Best seller of a month: highest Paid revenue (cancelled/refunded excluded). */
export function bestSellerReport(db: DB, month: string) {
  const ms = monthStats(db, month);
  if (!ms.bestSeller) return null;
  const eid = ms.bestSeller.employee_id;
  const mine = ms.paid.filter((o) => o.employee_id === eid);
  const top = [...mine].sort((a, b) => orderTotal(db, b.order_id) - orderTotal(db, a.order_id))[0];
  const byDay = new Map<string, number>();
  for (const o of mine)
    byDay.set(o.order_date, (byDay.get(o.order_date) ?? 0) + orderTotal(db, o.order_id));
  const days = [...byDay.values()];
  return {
    employee: db.employees.find((e) => e.employee_id === eid) ?? null,
    employee_id: eid,
    count: mine.length,
    revenue: ms.bestSeller.amount,
    topSaleDate: top?.order_date ?? null,
    topSaleAmount: top ? orderTotal(db, top.order_id) : 0,
    bonusDays: days.filter((d) => d > BONUS_THRESHOLD).length,
    dinnerDays: days.filter((d) => d > DINNER_THRESHOLD).length,
  };
}

export function monthReport(db: DB, month: string) {
  const turnover = monthStats(db, month).revenue;
  const expenses = monthExpenses(db, month);
  const totalExpenses = expensesTotal(expenses);
  return { month, turnover, expenses, totalExpenses, netProfit: turnover - totalExpenses };
}
