import { useSyncExternalStore } from "react";

export type Session = { seller_id: string; employee_id: number; full_name: string; role?: "seller" | "admin" | "owner"; token?: string };
export const getSessionToken = () => read()?.token;
export const isAdmin = (s: Session | null | undefined) => s?.role === "admin" || s?.role === "owner";
export const isOwner = (s: Session | null | undefined) => s?.role === "owner";
export const useIsAdmin = () => isAdmin(useSession());
const KEY = "crm-seller-session";
const listeners = new Set<() => void>();
let cache: Session | null | undefined;

function read(): Session | null {
  if (cache !== undefined) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (cache && !cache.token) cache = null;
  } catch {
    cache = null;
  }
  return cache ?? null;
}

export function setSession(s: Session | null) {
  cache = s;
  if (s) localStorage.setItem(KEY, JSON.stringify(s));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

/** undefined = not yet known (SSR / before hydration). */
export function useSession(): Session | null | undefined {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => undefined,
  );
}
