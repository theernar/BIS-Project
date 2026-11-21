import { createServerFn } from "@tanstack/react-start";

const MAX_FAILS = 5;
const LOCK_MS = 5 * 60 * 1000;
const LOCK_MSG = "For security reasons, login has been temporarily restricted. Please try again in 5 minutes.";

/** Username/password sign-in backed by Supabase Auth; role and status come only from employee_accounts. */
export const loginSeller = createServerFn({ method: "POST" })
  .validator((input: { username: string; password: string }) => ({
    username: String(input?.username ?? "").trim().toLowerCase().slice(0, 32),
    password: String(input?.password ?? "").slice(0, 128),
  }))
  .handler(async ({ data }) => {
    const bad = { ok: false as const, error: "Логин немесе құпиясөз қате." };
    if (!/^[a-z0-9._-]{3,32}$/.test(data.username) || !data.password) return bad;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabaseAdmin as any;
    const { data: att } = await db.from("login_attempts").select("failed_count, locked_until").eq("username", data.username).maybeSingle();
    const now = Date.now();
    const lockedMs = att?.locked_until ? new Date(att.locked_until).getTime() - now : 0;
    if (lockedMs > 0) return { ok: false as const, error: LOCK_MSG, lockedUntil: new Date(now + lockedMs).toISOString() };
    const fail = async () => {
      const prev = lockedMs <= 0 && att?.locked_until ? 0 : (att?.failed_count ?? 0);
      const count = prev + 1;
      if (count >= MAX_FAILS) {
        const until = new Date(now + LOCK_MS).toISOString();
        await db.from("login_attempts").upsert({ username: data.username, failed_count: 0, locked_until: until, updated_at: new Date().toISOString() });
        return { ok: false as const, error: LOCK_MSG, lockedUntil: until };
      }
      await db.from("login_attempts").upsert({ username: data.username, failed_count: count, locked_until: null, updated_at: new Date().toISOString() });
      return bad;
    };
    const { staffEmail, publicAuthClient } = await import("./staff-auth.server");
    const { data: auth, error } = await publicAuthClient().auth.signInWithPassword({ email: staffEmail(data.username), password: data.password });
    if (error || !auth.user) return fail();
    const { data: acc } = await db.from("employee_accounts").select("employee_id, username, role, active, session_version").eq("auth_user_id", auth.user.id).maybeSingle();
    if (!acc) return fail();
    await db.from("login_attempts").delete().eq("username", data.username);
    if (!acc.active) return { ok: false as const, error: "Аккаунт өшірілген. Әкімшіге хабарласыңыз." };
    const { data: emp } = await db.from("employees").select("full_name").eq("employee_id", acc.employee_id).maybeSingle();
    const { signToken } = await import("./session-token.server");
    const role = acc.role as "admin" | "seller" | "executive";
    const token = await signToken({ seller_id: acc.username, employee_id: acc.employee_id, role, sv: acc.session_version });
    return { ok: true as const, seller: { seller_id: acc.username, employee_id: acc.employee_id as number, full_name: (emp?.full_name ?? acc.username) as string, role, token } };
  });
