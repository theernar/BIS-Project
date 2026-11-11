import type { DB } from "./crm-logic";

/** One "Кассаны ашу" click: who opened the store and when (Asia/Almaty). */
export type StoreOpening = {
  opening_id: string;
  employee_id: number;
  full_name: string;
  date: string; // yyyy-MM-dd, Asia/Almaty
  time: string; // HH:mm:ss, Asia/Almaty
  opened_at: string; // ISO timestamp (UTC)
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

/** Average / earliest / latest opening time (HH:mm), using the first opening of each opened day only. */
export function openingStats(db: DB, month: string): { average: string; earliest: string; latest: string; days: number } | null {
  const firstPerDay = new Map<string, number>();
  for (const o of monthOpenings(db, month)) {
    const s = toSec(o.time);
    const cur = firstPerDay.get(o.date);
    if (cur === undefined || s < cur) firstPerDay.set(o.date, s);
  }
  const v = [...firstPerDay.values()];
  if (v.length === 0) return null;
  return {
    average: fmt(Math.round(v.reduce((a, b) => a + b, 0) / v.length)),
    earliest: fmt(Math.min(...v)),
    latest: fmt(Math.max(...v)),
    days: v.length,
  };
}
