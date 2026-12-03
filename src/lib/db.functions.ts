import { createServerFn } from "@tanstack/react-start";

type ChangesIn = Record<string, { upsert: Record<string, unknown>[]; delete: (string | number)[] }>;

export const loadRemoteDB = createServerFn({ method: "POST" })
  .validator((i: { token: string }) => ({ token: String(i?.token ?? "") }))
  .handler(async ({ data }) => {
    const { verifyToken } = await import("./session-token.server");
    const who = await verifyToken(data.token);
    const { loadAll } = await import("./db-sync.server");
    const { redactForRole } = await import("./sync-policy");
    // Sellers never receive cost prices, suppliers, expenses or customers — not even hidden in the UI.
    const db = redactForRole(who.role, (await loadAll()) as Record<string, Record<string, unknown>[]>);
    return { db: JSON.parse(JSON.stringify(db)) as Record<string, never[]> };
  });

export const pushChanges = createServerFn({ method: "POST" })
  .validator((i: { token: string; changes: ChangesIn }) => i)
  .handler(async ({ data }) => {
    const { verifyToken } = await import("./session-token.server");
    const who = await verifyToken(data.token);
    const { applyChanges, loadExisting, TABLES } = await import("./db-sync.server");
    const { authorizeChanges, isManager, rowsToCheck } = await import("./sync-policy");
    let changes: ChangesIn = {};
    for (const [t, c] of Object.entries(data.changes ?? {})) {
      if (!(t in TABLES)) throw new Error("Unknown table");
      if (t === "employees") throw new Error("Қызметкерлерді тек Қызметкерлер бөлімі арқылы өзгертіңіз");
      changes[t] = { upsert: Array.isArray(c?.upsert) ? c.upsert : [], delete: Array.isArray(c?.delete) ? c.delete : [] };
      if (t === "store_openings" && changes[t]) {
        const change = changes[t];
        if (change.delete.length && !isManager(who.role)) throw new Error("Бұл өзгерісті тек әкімші жасай алады");
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        for (const row of change.upsert) {
          if (row["closed_at"] || row["close_time"]) throw new Error("Кассаны жабу үшін касса батырмасын пайдаланыңыз");
          if (row["employee_id"] !== who.employee_id) throw new Error("Бұл касса басқа қызметкерге тиесілі");
          const { data: existing } = await supabaseAdmin.from("store_openings").select("closed_at").eq("opening_id", String(row["opening_id"])).maybeSingle();
          if (existing?.closed_at) throw new Error("Касса жабылған");
        }
      }
    }
    // Role rules (own sales only, no deleting financial history, hidden fields kept) — see sync-policy.ts.
    if (!isManager(who.role)) changes = authorizeChanges(who.role, who.employee_id, changes, await loadExisting(rowsToCheck(changes)));
    await applyChanges(changes as never);
    return { ok: true };
  });

export const importLocalDB = createServerFn({ method: "POST" })
  .validator((i: { token: string; db: Record<string, Record<string, unknown>[]> }) => i)
  .handler(async ({ data }) => {
    const { verifyToken } = await import("./session-token.server");
    const who = await verifyToken(data.token);
    const { isManager } = await import("./sync-policy");
    // The first import replaces every table, so only an administrator may run it.
    if (!isManager(who.role)) return { imported: false };
    const { importOnce } = await import("./db-sync.server");
    return { imported: await importOnce(data.db ?? {}) };
  });
