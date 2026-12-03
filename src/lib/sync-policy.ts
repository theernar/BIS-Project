/**
 * Server-side access rules for the browser sync (loadRemoteDB / pushChanges).
 * Pure functions: the server fetches the affected database rows and passes them in,
 * so the rules can be unit-tested without Supabase.
 */
export type Role = "seller" | "admin" | "executive";
export type Row = Record<string, unknown>;
export type ChangeSet = Record<string, { upsert: Row[]; delete: (string | number)[] }>;
/** Current database rows touched by a change set, keyed by primary key. */
export type Existing = {
  orders: Map<number, Row>;
  order_items: Map<number, Row>;
  products: Map<number, Row>;
  defects: Map<number, Row>;
};

export const isManager = (role: Role) => role === "admin" || role === "executive";

/** Fields a seller never receives; on seller writes the server keeps the stored values. */
export const HIDDEN_FIELDS = { products: ["cost_price", "supplier_name"], defects: ["cost_price"] } as const;
/** Whole collections a seller neither receives nor changes. */
const MANAGER_ONLY_TABLES = ["expenses", "customers"];
/** Collections where a seller may add or edit rows but never delete them. */
const NO_SELLER_DELETE = ["orders", "procurements", "stock_movements"];

const DENIED = "Бұл өзгерісті тек әкімші жасай алады";
const NOT_YOURS = "Бұл сату басқа қызметкерге тиесілі";

const omit = (row: Row, keys: readonly string[]) => {
  const out = { ...row };
  for (const k of keys) delete out[k];
  return out;
};

/** What a role may read: sellers get no cost prices, suppliers, expenses or customers. */
export function redactForRole<T extends Record<string, Row[]>>(role: Role, db: T): T {
  if (isManager(role)) return db;
  const out: Record<string, Row[]> = { ...db };
  for (const t of MANAGER_ONLY_TABLES) out[t] = [];
  out["products"] = (db["products"] ?? []).map((p) => omit(p, HIDDEN_FIELDS.products));
  out["defects"] = (db["defects"] ?? []).map((d) => omit(d, HIDDEN_FIELDS.defects));
  return out as T;
}

/** Ids of the existing rows needed to check a seller's change set. */
export function rowsToCheck(changes: ChangeSet) {
  const pk = { orders: "order_id", order_items: "order_item_id", products: "product_id", defects: "defect_id" } as const;
  const ids = (t: keyof typeof pk) => (changes[t]?.upsert ?? []).map((r) => Number(r[pk[t]]));
  const itemIds = [...ids("order_items"), ...(changes["order_items"]?.delete ?? []).map(Number)];
  return {
    orders: [...ids("orders"), ...(changes["order_items"]?.upsert ?? []).map((i) => Number(i["order_id"]))],
    order_items: itemIds,
    products: [...ids("products"), ...(changes["defects"]?.upsert ?? []).map((d) => Number(d["product_id"]))],
    defects: ids("defects"),
  };
}

/**
 * Validates a change set for the signed-in role and returns the version to write.
 * Managers pass unchanged. Sellers may only touch their own sales, can't delete
 * financial history, and can't change hidden fields (the stored values are kept).
 */
export function authorizeChanges(role: Role, employeeId: number, changes: ChangeSet, existing: Existing): ChangeSet {
  if (isManager(role)) return changes;
  const out: ChangeSet = {};
  const owns = (order: Row | undefined) => order !== undefined && Number(order["employee_id"]) === employeeId;
  const incomingOrders = new Map((changes["orders"]?.upsert ?? []).map((o) => [Number(o["order_id"]), o]));
  const orderIsMine = (orderId: number) => {
    const stored = existing.orders.get(orderId);
    const incoming = incomingOrders.get(orderId);
    return (stored === undefined || owns(stored)) && (stored !== undefined || owns(incoming)) && (incoming === undefined || owns(incoming));
  };

  for (const [table, change] of Object.entries(changes)) {
    if (!change.upsert.length && !change.delete.length) continue;
    if (MANAGER_ONLY_TABLES.includes(table)) throw new Error(DENIED);
    if (NO_SELLER_DELETE.includes(table) && change.delete.length) throw new Error(DENIED);
    let upsert = change.upsert;

    if (table === "orders") {
      for (const o of upsert) if (!orderIsMine(Number(o["order_id"]))) throw new Error(NOT_YOURS);
    }
    if (table === "order_items") {
      for (const i of upsert) {
        const stored = existing.order_items.get(Number(i["order_item_id"]));
        if (stored && !orderIsMine(Number(stored["order_id"]))) throw new Error(NOT_YOURS);
        if (!orderIsMine(Number(i["order_id"]))) throw new Error(NOT_YOURS);
      }
      for (const id of change.delete) {
        const stored = existing.order_items.get(Number(id));
        if (stored && !orderIsMine(Number(stored["order_id"]))) throw new Error(NOT_YOURS);
      }
    }
    if (table === "products") {
      upsert = upsert.map((p) => {
        const stored = existing.products.get(Number(p["product_id"]));
        const row = { ...p };
        for (const k of HIDDEN_FIELDS.products) row[k] = stored ? stored[k] : k === "cost_price" ? 0 : "";
        return row;
      });
    }
    if (table === "defects") {
      upsert = upsert.map((d) => {
        const stored = existing.defects.get(Number(d["defect_id"]));
        const product = existing.products.get(Number(d["product_id"]));
        return { ...d, cost_price: stored ? stored["cost_price"] : product?.["cost_price"] ?? 0 };
      });
    }
    out[table] = { upsert, delete: change.delete };
  }
  return out;
}
