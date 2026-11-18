/** Signed session tokens for seller/admin sign-in (HMAC-SHA256, Web Crypto — works on Workers). */
export type TokenPayload = { seller_id: string; employee_id: number; role: "seller" | "admin" | "executive"; sv?: number; exp: number };

const enc = new TextEncoder();
const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

async function hmac(body: string) {
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!secret) throw new Error("Server secret missing");
  const key = await crypto.subtle.importKey("raw", enc.encode("aza-session:" + secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(body)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function signToken(p: Omit<TokenPayload, "exp">) {
  const body = b64(JSON.stringify({ ...p, exp: Date.now() + 30 * 864e5 }));
  return `${body}.${await hmac(body)}`;
}

export async function verifyToken(token: unknown): Promise<TokenPayload> {
  if (typeof token !== "string" || !token.includes(".")) throw new Error("Жүйеге қайта кіріңіз");
  const [body, sig] = token.split(".");
  if (!body || !sig || (await hmac(body)) !== sig) throw new Error("Жүйеге қайта кіріңіз");
  const p = JSON.parse(unb64(body)) as TokenPayload;
  if (!(p.exp > Date.now())) throw new Error("Жүйеге қайта кіріңіз");
  // Every request re-checks the account: deactivation, role change or password reset ends old sessions at once.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: acc } = await (supabaseAdmin as any).from("employee_accounts").select("role, active, session_version").eq("employee_id", p.employee_id).maybeSingle();
  if (!acc || !acc.active || acc.role !== p.role || acc.session_version !== p.sv) throw new Error("Жүйеге қайта кіріңіз");
  return p;
}
