import { createServerFn } from "@tanstack/react-start";

type ChangesIn = Record<string, { upsert: Record<string, unknown>[]; delete: (string | number)[] }>;

export const loadRemoteDB = createServerFn({ method: "POST" })
  .inputValidator((i: { token: string }) => ({ token: String(i?.token ?? "") }))
  .handler(async ({ data }) => {
    const { verifyToken } = await import("./session-token.server");
    await verifyToken(data.token);
    const { loadAll } = await import("./db-sync.server");
    return { db: JSON.parse(JSON.stringify(await loadAll())) as Record<string, never[]> };
  });

export const pushChanges = createServerFn({ method: "POST" })
  .inputValidator((i: { token: string; changes: ChangesIn }) => i)
  .handler(async ({ data }) => {
    const { verifyToken } = await import("./session-token.server");
    const who = await verifyToken(data.token);
    const { applyChanges, TABLES } = await import("./db-sync.server");
    const changes: ChangesIn = {};
    for (const [t, c] of Object.entries(data.changes ?? {})) {
      if (!(t in TABLES)) throw new Error("Unknown table");
      if ((t === "expenses" || t === "employees") && who.role !== "admin") throw new Error("Бұл өзгерісті тек әкімші жасай алады");
      changes[t] = { upsert: Array.isArray(c?.upsert) ? c.upsert : [], delete: Array.isArray(c?.delete) ? c.delete : [] };
    }
    await applyChanges(changes as never);
    return { ok: true };
  });

export const importLocalDB = createServerFn({ method: "POST" })
  .inputValidator((i: { token: string; db: Record<string, Record<string, unknown>[]> }) => i)
  .handler(async ({ data }) => {
    const { verifyToken } = await import("./session-token.server");
    await verifyToken(data.token);
    const { importOnce } = await import("./db-sync.server");
    return { imported: await importOnce(data.db ?? {}) };
  });
