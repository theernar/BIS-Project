/** Builds a role-scoped, factual snapshot of Aza Market data for the Aza AI assistant. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { TokenPayload } from "./session-token.server";
import { LOW_STOCK_THRESHOLD } from "./crm-logic";

const day = (d: string | Date) => new Date(d).toLocaleDateString("sv-SE", { timeZone: "Asia/Almaty" });
const sum = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0));

export async function buildAiContext(who: TokenPayload) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const manager = who.role === "admin" || who.role === "executive";
  const since = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10);

  const [prod, ord, items, defects, exp, opens, staff, accs] = await Promise.all([
    db.from("products").select("product_id,name,category,price,cost_price,stock_qty,brand,platform").order("name").limit(500),
    (manager ? db.from("orders").select("*") : db.from("orders").select("*").eq("employee_id", who.employee_id)).gte("order_date", since).limit(5000),
    db.from("order_items").select("order_id,product_id,quantity,unit_price").limit(20000),
    db.from("defects").select("product_id,quantity,reason,cost_price,reported_date").gte("reported_date", since),
    manager ? db.from("expenses").select("title,category,amount,expense_date").gte("expense_date", since) : Promise.resolve({ data: [] }),
    (manager ? db.from("store_openings").select("employee_id,full_name,date,time,close_time") : db.from("store_openings").select("employee_id,full_name,date,time,close_time").eq("employee_id", who.employee_id)).gte("date", since),
    db.from("employees").select("employee_id,full_name"),
    db.from("employee_accounts").select("employee_id,role,active,start_date"),
  ]);

  const products = (prod.data ?? []) as any[];
  const pname = new Map(products.map((p) => [p.product_id, p.name]));
  const orders = ((ord.data ?? []) as any[]).filter((o) => o.status === "Paid");
  const ids = new Set(orders.map((o) => o.order_id));
  const lines = ((items.data ?? []) as any[]).filter((l) => ids.has(l.order_id));

  const byDay: Record<string, { revenue: number; orders: number }> = {};
  for (const o of orders) { const k = o.order_date; byDay[k] ??= { revenue: 0, orders: 0 }; byDay[k].revenue += Number(o.total_amount); byDay[k].orders++; }
  const byMonth: Record<string, number> = {};
  for (const o of orders) byMonth[o.order_date.slice(0, 7)] = (byMonth[o.order_date.slice(0, 7)] ?? 0) + Number(o.total_amount);
  const sold: Record<string, { qty: number; revenue: number }> = {};
  for (const l of lines) { const n = pname.get(l.product_id) ?? `#${l.product_id}`; sold[n] ??= { qty: 0, revenue: 0 }; sold[n].qty += l.quantity; sold[n].revenue += l.quantity * Number(l.unit_price); }
  const bySeller: Record<string, number> = {};
  if (manager) for (const o of orders) { const n = o.seller_name ?? `#${o.employee_id}`; bySeller[n] = (bySeller[n] ?? 0) + Number(o.total_amount); }
  const byPay: Record<string, number> = {};
  for (const o of orders) byPay[o.payment_method ?? "—"] = (byPay[o.payment_method ?? "—"] ?? 0) + Number(o.total_amount);

  const roleName = (r: string) => (r === "admin" ? "Администратор" : r === "executive" ? "Бизнестің бас басшысы" : "Сатушы");
  const acc = new Map(((accs.data ?? []) as any[]).map((a) => [a.employee_id, a]));

  return {
    today: day(new Date()),
    period_note: `Деректер ${since} бастап (соңғы 120 күн). Тек "Paid" күйіндегі сатылымдар есептеледі. Валюта: теңге (₸).`,
    current_user: { employee_id: who.employee_id, role: roleName(who.role), scope: manager ? "барлық дүкен деректері" : "тек өз сатылымдары; өзіндік құн, шығындар және басқа қызметкерлердің деректері жабық" },
    sales: {
      total_revenue: sum(orders.map((o) => Number(o.total_amount))),
      order_count: orders.length,
      by_month: byMonth,
      by_day: byDay,
      by_payment_method: byPay,
      top_products: Object.entries(sold).sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 25).map(([name, v]) => ({ name, ...v })),
      ...(manager ? { by_seller: bySeller } : {}),
    },
    inventory: {
      product_count: products.length,
      low_stock_threshold: LOW_STOCK_THRESHOLD,
      low_stock: products.filter((p) => p.stock_qty < LOW_STOCK_THRESHOLD).map((p) => ({ name: p.name, stock: p.stock_qty })),
      products: products.map((p) => ({ name: p.name, category: p.category, brand: p.brand, price: Number(p.price), stock: p.stock_qty, ...(manager ? { cost_price: Number(p.cost_price) } : {}) })),
      ...(manager ? { stock_value_at_cost: sum(products.map((p) => p.stock_qty * Number(p.cost_price))) } : {}),
    },
    defects: (defects.data ?? []).map((d: any) => ({ product: pname.get(d.product_id), qty: d.quantity, reason: d.reason, date: d.reported_date, ...(manager ? { cost: Number(d.cost_price) } : {}) })),
    ...(manager ? {
      finances: {
        expenses: exp.data ?? [],
        expenses_by_month: ((exp.data ?? []) as any[]).reduce((m: Record<string, number>, e) => { const k = e.expense_date.slice(0, 7); m[k] = (m[k] ?? 0) + Number(e.amount); return m; }, {}),
        gross_profit_estimate: sum(lines.map((l) => l.quantity * (Number(l.unit_price) - Number(products.find((p) => p.product_id === l.product_id)?.cost_price ?? 0)))),
      },
      employees: ((staff.data ?? []) as any[]).filter((e) => acc.has(e.employee_id)).map((e) => ({ name: e.full_name, position: roleName(acc.get(e.employee_id).role), active: acc.get(e.employee_id).active, start_date: acc.get(e.employee_id).start_date })),
    } : {}),
    store_openings: opens.data ?? [],
  };
}
