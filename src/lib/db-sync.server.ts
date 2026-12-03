import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Every browser-store collection and its Supabase table primary key. */
export const TABLES = {
  customers: "customer_id", employees: "employee_id", products: "product_id", orders: "order_id",
  order_items: "order_item_id", defects: "defect_id", procurements: "procurement_id",
  stock_movements: "movement_id", expenses: "expense_id", store_openings: "opening_id",
} as const;
export type TableName = keyof typeof TABLES;
export type Changes = Partial<Record<TableName, { upsert: Record<string, unknown>[]; delete: (string | number)[] }>>;
// Parents first for upserts, children first for deletes.
const ORDER: TableName[] = ["customers", "employees", "products", "orders", "order_items", "defects", "procurements", "stock_movements", "expenses", "store_openings"];
const NUMERIC: Record<string, string[]> = {
  products: ["price", "cost_price"], orders: ["total_amount"], order_items: ["unit_price"], defects: ["cost_price"], expenses: ["amount"],
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = () => supabaseAdmin as any;

function toRow(t: TableName, r: Record<string, unknown>) {
  const row = { ...r };
  for (const k of Object.keys(row)) if (row[k] === undefined) row[k] = null;
  if (t === "orders" && !row["customer_id"]) row["customer_id"] = null;
  return row;
}
function fromRow(t: TableName, r: Record<string, unknown>) {
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(r)) if (v !== null) o[k] = v;
  for (const k of NUMERIC[t] ?? []) if (o[k] !== undefined) o[k] = Number(o[k]);
  if (t === "orders") o["customer_id"] = Number(o["customer_id"] ?? 0);
  if (t === "products") { for (const k of ["image_url", "supplier_name", "description", "brand", "sku", "barcode"]) o[k] ??= ""; o["platform"] ??= "universal"; o["models"] ??= []; }
  if (t === "expenses") o["description"] ??= "";
  return o;
}

export async function loadAll() {
  const out: Record<string, unknown[]> = {};
  await Promise.all(ORDER.map(async (t) => {
    const { data, error } = await db().from(t).select("*").order(TABLES[t]).limit(10000);
    if (error) throw new Error(`${t}: ${error.message}`);
    out[t] = (data ?? []).map((r: Record<string, unknown>) => fromRow(t, r));
  }));
  return out;
}

export async function applyChanges(changes: Changes) {
  for (const t of [...ORDER].reverse()) {
    const ids = changes[t]?.delete ?? [];
    if (ids.length) { const { error } = await db().from(t).delete().in(TABLES[t], ids); if (error) throw new Error(`${t}: ${error.message}`); }
  }
  for (const t of ORDER) {
    const rows = changes[t]?.upsert ?? [];
    if (rows.length) { const { error } = await db().from(t).upsert(rows.map((r) => toRow(t, r)), { onConflict: TABLES[t] }); if (error) throw new Error(`${t}: ${error.message}`); }
  }
}

/** Current rows a seller's change set touches, for the checks in sync-policy.ts. */
export async function loadExisting(ids: Record<"orders" | "order_items" | "products" | "defects", number[]>) {
  const out = { orders: new Map(), order_items: new Map(), products: new Map(), defects: new Map() } as Record<keyof typeof ids, Map<number, Record<string, unknown>>>;
  await Promise.all((Object.keys(ids) as (keyof typeof ids)[]).map(async (t) => {
    const wanted = [...new Set(ids[t].filter(Number.isFinite))];
    if (!wanted.length) return;
    const { data, error } = await db().from(t).select("*").in(TABLES[t], wanted);
    if (error) throw new Error(`${t}: ${error.message}`);
    for (const r of data ?? []) out[t].set(Number(r[TABLES[t]]), fromRow(t, r));
  }));
  return out;
}

/** One-time copy of a browser's records into Supabase (first browser wins). */
export async function importOnce(all: Record<string, Record<string, unknown>[]>) {
  const { data } = await db().from("app_meta").select("value").eq("key", "imported").maybeSingle();
  if (data) return false;
  for (const t of [...ORDER].reverse()) { const { error } = await db().from(t).delete().not(TABLES[t], "is", null); if (error) throw new Error(`${t}: ${error.message}`); }
  const changes: Changes = {};
  for (const t of ORDER) changes[t] = { upsert: all[t] ?? [], delete: [] };
  await applyChanges(changes);
  await db().from("app_meta").upsert({ key: "imported", value: new Date().toISOString() });
  return true;
}
