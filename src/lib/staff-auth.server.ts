import { createClient } from "@supabase/supabase-js";

/** Employees sign in with a username; Supabase Auth needs an email, so each username maps to a fixed internal address. */
export const staffEmail = (username: string) => `${username}@staff.aza-market.local`;

export function publicAuthClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}
