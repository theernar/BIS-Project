import { t } from "./i18n-core";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { withTotals, type DB } from "./crm-logic";
import { seed } from "./crm-seed";
import { getSessionToken, setSession } from "./session";
import { importLocalDB, loadRemoteDB, pushChanges } from "./db.functions";

const KEY = "crm-erp-db-v3";
const IMPORTED_KEY = "crm-imported-to-supabase-v1";
/** Empty until Supabase data loads, so sample records never show or get saved. */
const EMPTY: DB = { customers: [], employees: [], products: [], orders: [], order_items: [], defects: [], procurements: [], stock_movements: [], expenses: [], store_openings: [] };
let state: DB = EMPTY;
let loaded = false;
let hadLocalData = false;
let pending = 0;
const saves = new Set<Promise<unknown>>();
let saveFailed = false;
export async function waitForSaves() {
  await Promise.all([...saves]);
  if (saveFailed) throw new Error(t("Сатулар сақталмады. Кассаны жаппас бұрын бетті жаңартып, сатуларды тексеріңіз."));
}
const listeners = new Set<() => void>();

/** Collections mirrored to Supabase tables, with their primary key. */
const PK = {
  customers: "customer_id", employees: "employee_id", products: "product_id", orders: "order_id",
  order_items: "order_item_id", defects: "defect_id", procurements: "procurement_id",
  stock_movements: "movement_id", expenses: "expense_id", store_openings: "opening_id",
} as const;
type Table = keyof typeof PK;
type Row = Record<string, unknown>;
const rows = (db: DB, t: Table) => ((db[t] ?? []) as unknown as Row[]);

/** Fills product fields added after the user's data was saved (image, supplier, cost, description). */
function migrate(db: DB): DB {
  return {
    ...db,
    customers: db.customers ?? [],
    order_items: db.order_items ?? [],
    defects: db.defects ?? [],
    procurements: db.procurements ?? [],
    stock_movements: db.stock_movements ?? [],
    expenses: db.expenses ?? [],
    store_openings: db.store_openings ?? [],
    employees: (db.employees ?? []).map((e) => {
      const code = e.seller_code ?? seed.employees.find((s) => s.employee_id === e.employee_id)?.seller_code;
      return code ? { ...e, seller_code: code } : e;
    }),
    products: (db.products ?? []).map((p) => {
      const s = seed.products.find((s) => s.product_id === p.product_id);
      // Bundled sample photos have different addresses in preview and live site; use this build's copy.
      const local = !!p.image_url?.startsWith("/");
      return {
        ...p,
        image_url: local && s ? s.image_url : p.image_url ?? "",
        supplier_name: p.supplier_name ?? s?.supplier_name ?? "",
        cost_price: p.cost_price ?? s?.cost_price ?? 0,
        description: p.description ?? s?.description ?? "",
      };
    }),
  };
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { state = withTotals(migrate(JSON.parse(raw))); hadLocalData = true; }
  } catch {
    /* ignore */
  }
}

function commit(next: DB) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

/** Rows added/changed and ids removed between two snapshots. */
export function diffDB(prev: DB, next: DB) {
  const changes: Partial<Record<Table, { upsert: Row[]; delete: (string | number)[] }>> = {};
  for (const t of Object.keys(PK) as Table[]) {
    const k = PK[t];
    const before = new Map(rows(prev, t).map((r) => [r[k], JSON.stringify(r)]));
    const nextIds = new Set(rows(next, t).map((r) => r[k]));
    const upsert = rows(next, t).filter((r) => before.get(r[k]) !== JSON.stringify(r));
    const del = [...before.keys()].filter((id) => !nextIds.has(id)) as (string | number)[];
    if (upsert.length || del.length) changes[t] = { upsert, delete: del };
  }
  return changes;
}

export function getDB() {
  load();
  return state;
}

export function setDB(next: DB) {
  load();
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    toast.error(t("Интернет жоқ. Өзгерістер сақталмады — қосылғаннан кейін қайталаңыз."));
    return;
  }
  const prev = state;
  const after = withTotals(next);
  commit(after);
  const token = getSessionToken();
  const changes = diffDB(prev, after);
  delete changes.employees; // employees change only through the admin account functions
  if (!token || !Object.keys(changes).length) return;
  pending++;
  const request = pushChanges({ data: { token, changes: changes as never } })
    .catch((e: unknown) => {
      saveFailed = true;
      toast.error(t("Supabase-ке сақталмады: ") + (e instanceof Error ? e.message : t("қате")));
    })
    .finally(() => { saves.delete(request); pending--; if (!pending) void refreshDB(); });
  saves.add(request);
}

/** Replaces local records with the current Supabase data (skipped while saves are in flight). */
export async function refreshDB() {
  const token = getSessionToken();
  if (!token || pending || (typeof navigator !== "undefined" && !navigator.onLine)) return;
  try {
    const { db } = await loadRemoteDB({ data: { token } });
    if (pending) return;
    const next = withTotals(migrate(db as unknown as DB));
    if (JSON.stringify(next) !== JSON.stringify(state)) commit(next);
  } catch (e) {
    if (e instanceof Error && e.message.includes("Жүйеге қайта кіріңіз")) setSession(null); // deactivated, role changed or password reset
    /* keep the last loaded copy (read-only offline) */
  }
}

/** First sign-in: copy this browser's earlier records into Supabase once, then keep in sync. */
export function startSync(): () => void {
  load();
  let stop = false;
  void (async () => {
    const token = getSessionToken();
    if (token && hadLocalData && !localStorage.getItem(IMPORTED_KEY) && navigator.onLine) {
      try {
        await importLocalDB({ data: { token, db: state as never } });
        localStorage.setItem(IMPORTED_KEY, "1");
      } catch { /* retry next time */ }
    }
    if (!stop) await refreshDB();
  })();
  const id = window.setInterval(() => void refreshDB(), 5000);
  const onFocus = () => void refreshDB();
  window.addEventListener("focus", onFocus);
  window.addEventListener("online", onFocus);
  return () => { stop = true; clearInterval(id); window.removeEventListener("focus", onFocus); window.removeEventListener("online", onFocus); };
}

export function useDB(): DB {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getDB,
    () => EMPTY,
  );
}
