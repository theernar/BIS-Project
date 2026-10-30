import { useSyncExternalStore } from "react";
import type { DB } from "./crm-logic";
import { seed } from "./crm-seed";

const KEY = "crm-erp-db-v1";
let state: DB = seed;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = JSON.parse(raw);
  } catch {
    /* ignore */
  }
}

export function getDB() {
  load();
  return state;
}

export function setDB(next: DB) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function resetDB() {
  setDB(seed);
}

export function useDB(): DB {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getDB,
    () => seed,
  );
}
