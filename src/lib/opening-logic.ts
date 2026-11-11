import type { DB } from "./crm-logic";

/** One "Кассаны ашу" click: who opened the store and when (Asia/Almaty). */
export type StoreOpening = {
  opening_id: string;
  employee_id: number;
  full_name: string;
  date: string; // yyyy-MM-dd, Asia/Almaty
  time: string; // HH:mm:ss, Asia/Almaty
  opened_at: string; // ISO timestamp (UTC)
  close_time?: string | undefined; // HH:mm:ss, Asia/Almaty, set on "кассаны жабу"
  closed_at?: string | undefined;
};

export const STORE_TZ = "Asia/Almaty";

/** Date and time parts of `at` in Kazakhstan local time. */
export function almatyParts(at: Date): { date: string; time: string } {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: STORE_TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const p = Object.fromEntries(f.formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p["year"]}-${p["month"]}-${p["day"]}`, time: `${p["hour"]}:${p["minute"]}:${p["second"]}` };
}

/** Adds an opening record; a repeated id (refresh / reopen of the same session) is ignored. */
export function addOpening(db: DB, rec: StoreOpening): DB {
  const list = db.store_openings ?? [];
  if (list.some((o) => o.opening_id === rec.opening_id)) return db;
  return { ...db, store_openings: [...list, rec] };
}

export function monthOpenings(db: DB, month: string): StoreOpening[] {
  return (db.store_openings ?? [])
    .filter((o) => o.date.startsWith(month))
    .sort((a, b) => b.opened_at.localeCompare(a.opened_at));
}

const toSec = (t: string) => { const [h = 0, m = 0, s = 0] = t.split(":").map(Number); return h * 3600 + m * 60 + s; };
const fmt = (sec: number) => `${String(Math.floor(sec / 3600)).padStart(2, "0")}:${String(Math.floor((sec % 3600) / 60)).padStart(2, "0")}`;

/** Records closing time on the same session's opening record; ignored if already closed or unknown. */
export function closeOpening(db: DB, openingId: string, at: Date): DB {
  const list = db.store_openings ?? [];
  const o = list.find((x) => x.opening_id === openingId);
  if (!o || o.close_time) return db;
  const { time } = almatyParts(at);
  return { ...db, store_openings: list.map((x) => (x === o ? { ...x, close_time: time, closed_at: at.toISOString() } : x)) };
}

type Stat = { time: string; name: string };
export type OpeningStats = { average: string; earliest: Stat; latest: Stat; earliestClose: Stat | null; days: number };

/** Monthly stats using the first opening of each opened day; earliest close over days with a recorded close. */
export function openingStats(db: DB, month: string): OpeningStats | null {
  const firstPerDay = new Map<string, StoreOpening>();
  const closePerDay = new Map<string, StoreOpening>();
  for (const o of monthOpenings(db, month)) {
    const cur = firstPerDay.get(o.date);
    if (!cur || toSec(o.time) < toSec(cur.time)) firstPerDay.set(o.date, o);
    if (o.close_time) {
      const c = closePerDay.get(o.date);
      if (!c || toSec(o.close_time) < toSec(c.close_time!)) closePerDay.set(o.date, o);
    }
  }
  const v = [...firstPerDay.values()];
  if (v.length === 0) return null;
  const by = (a: StoreOpening[], t: (o: StoreOpening) => number, dir: 1 | -1) => a.reduce((b, o) => (dir * (t(o) - t(b)) < 0 ? o : b));
  const e = by(v, (o) => toSec(o.time), 1), l = by(v, (o) => toSec(o.time), -1);
  const cl = [...closePerDay.values()];
  const ec = cl.length ? by(cl, (o) => toSec(o.close_time!), 1) : null;
  return {
    average: fmt(Math.round(v.reduce((a, o) => a + toSec(o.time), 0) / v.length)),
    earliest: { time: fmt(toSec(e.time)), name: e.full_name },
    latest: { time: fmt(toSec(l.time)), name: l.full_name },
    earliestClose: ec ? { time: fmt(toSec(ec.close_time!)), name: ec.full_name } : null,
    days: v.length,
  };
}
