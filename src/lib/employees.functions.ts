import { createServerFn } from "@tanstack/react-start";

export type StaffRole = "owner" | "admin" | "seller";
export type StaffAccount = {
  employee_id: number; full_name: string; username: string; role: StaffRole; active: boolean;
  phone: string; birth_date: string | null; gender: "male" | "female" | null; start_date: string;
};
type Base = { full_name: string; phone: string; birth_date: string; gender: "male" | "female" | null; role: StaffRole; start_date: string; active: boolean; username: string };

const USER_RE = /^[a-z0-9._-]{3,32}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const POSITION: Record<StaffRole, string> = { owner: "Главный руководитель бизнеса", admin: "Администратор", seller: "Сатушы" };

function clean(i: Partial<Base>): Base {
  const v: Base = {
    full_name: String(i.full_name ?? "").trim().slice(0, 100),
    phone: String(i.phone ?? "").trim().slice(0, 30),
    birth_date: String(i.birth_date ?? ""),
    gender: i.gender === "male" || i.gender === "female" ? i.gender : null,
    role: i.role === "owner" || i.role === "admin" ? i.role : "seller",
    start_date: String(i.start_date ?? "") || new Date().toISOString().slice(0, 10),
    active: i.active !== false,
    username: String(i.username ?? "").trim().toLowerCase(),
  };
  if (!v.full_name) throw new Error("Аты-жөнін енгізіңіз");
  if (!/^\+?[0-9 ()-]{7,30}$/.test(v.phone)) throw new Error("Телефон нөмірін дұрыс енгізіңіз");
  if (!DATE_RE.test(v.birth_date) || v.birth_date > new Date().toISOString().slice(0, 10)) throw new Error("Туған күнін дұрыс енгізіңіз");
  if (!DATE_RE.test(v.start_date)) throw new Error("Жұмысқа кірген күнін дұрыс енгізіңіз");
  if (!USER_RE.test(v.username)) throw new Error("Логин 3–32 таңба: кіші латын әріптері, сандар, . _ -");
  return v;
}
const checkPassword = (p: unknown) => {
  const s = String(p ?? "");
  if (s.length < 8 || s.length > 72) throw new Error("Құпиясөз кемінде 8 таңба болуы керек");
  return s;
};

async function asAdmin(token: string) {
  const { verifyToken } = await import("./session-token.server");
  const who = await verifyToken(token);
  if (who.role !== "admin" && who.role !== "owner") throw new Error("Бұл әрекетті тек әкімші жасай алады");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { who, db: supabaseAdmin as any };
}

export const listStaff = createServerFn({ method: "POST" })
  .validator((i: { token: string }) => ({ token: String(i?.token ?? "") }))
  .handler(async ({ data }) => {
    const { db } = await asAdmin(data.token);
    const [{ data: accs, error }, { data: emps }] = await Promise.all([
      db.from("employee_accounts").select("employee_id, username, role, active, phone, birth_date, gender, start_date").order("employee_id"),
      db.from("employees").select("employee_id, full_name"),
    ]);
    if (error) throw new Error(error.message);
    const names = new Map((emps ?? []).map((e: { employee_id: number; full_name: string }) => [e.employee_id, e.full_name]));
    return (accs ?? []).map((a: Omit<StaffAccount, "full_name">) => ({ ...a, full_name: names.get(a.employee_id) ?? a.username })) as StaffAccount[];
  });

export const createStaff = createServerFn({ method: "POST" })
  .validator((i: { token: string; employee: Partial<Base>; password: string }) => ({ token: String(i?.token ?? ""), employee: clean(i?.employee ?? {}), password: checkPassword(i?.password) }))
  .handler(async ({ data }) => {
    const { db } = await asAdmin(data.token);
    const e = data.employee;
    const { data: taken } = await db.from("employee_accounts").select("employee_id").eq("username", e.username).maybeSingle();
    if (taken) throw new Error("Бұл логин бос емес");
    const { staffEmail } = await import("./staff-auth.server");
    const { data: created, error: aerr } = await db.auth.admin.createUser({ email: staffEmail(e.username), password: data.password, email_confirm: true, user_metadata: { username: e.username } });
    if (aerr || !created?.user) throw new Error(aerr?.message?.includes("already") ? "Бұл логин бос емес" : "Аккаунт жасалмады");
    const uid = created.user.id;
    try {
      const { data: max } = await db.from("employees").select("employee_id").order("employee_id", { ascending: false }).limit(1).maybeSingle();
      const employee_id = Math.max(0, max?.employee_id ?? 0) + 1;
      const { error: e1 } = await db.from("employees").insert({ employee_id, full_name: e.full_name, position: POSITION[e.role], email: staffEmail(e.username), seller_code: e.username.toUpperCase() });
      if (e1) throw e1;
      const { error: e2 } = await db.from("employee_accounts").insert({ employee_id, auth_user_id: uid, username: e.username, role: e.role, active: e.active, phone: e.phone, birth_date: e.birth_date, gender: e.gender, start_date: e.start_date });
      if (e2) { await db.from("employees").delete().eq("employee_id", employee_id); throw e2; }
      return { employee_id };
    } catch (err) {
      await db.auth.admin.deleteUser(uid);
      throw new Error(err instanceof Error && err.message.includes("username") ? "Бұл логин бос емес" : "Тіркеу аяқталмады, қайталап көріңіз");
    }
  });

export const updateStaff = createServerFn({ method: "POST" })
  .validator((i: { token: string; employee_id: number; employee: Partial<Base> }) => ({ token: String(i?.token ?? ""), employee_id: Number(i?.employee_id), employee: clean(i?.employee ?? {}) }))
  .handler(async ({ data }) => {
    const { who, db } = await asAdmin(data.token);
    const e = data.employee;
    const { data: acc } = await db.from("employee_accounts").select("auth_user_id, username, role, active, session_version").eq("employee_id", data.employee_id).maybeSingle();
    if (!acc) throw new Error("Қызметкер табылмады");
    if (who.role !== "owner" && (acc.role === "owner" || (e.role === "owner" && acc.role !== "owner"))) throw new Error("Бұл лауазымды тек бизнес басшысы бере алады");
    if (data.employee_id === who.employee_id && (e.role !== who.role || !e.active)) throw new Error("Өз рөліңізді немесе күйіңізді өзгерте алмайсыз");
    const { staffEmail } = await import("./staff-auth.server");
    if (e.username !== acc.username) {
      const { data: taken } = await db.from("employee_accounts").select("employee_id").eq("username", e.username).maybeSingle();
      if (taken) throw new Error("Бұл логин бос емес");
      const { error } = await db.auth.admin.updateUserById(acc.auth_user_id, { email: staffEmail(e.username), email_confirm: true });
      if (error) throw new Error("Логин өзгертілмеді");
    }
    const revoke = e.role !== acc.role || !e.active || e.username !== acc.username;
    const { error } = await db.from("employee_accounts").update({ username: e.username, role: e.role, active: e.active, phone: e.phone, birth_date: e.birth_date, gender: e.gender, start_date: e.start_date, session_version: acc.session_version + (revoke ? 1 : 0) }).eq("employee_id", data.employee_id);
    if (error) throw new Error("Сақталмады");
    await db.from("employees").update({ full_name: e.full_name, position: POSITION[e.role], email: staffEmail(e.username), seller_code: e.username.toUpperCase() }).eq("employee_id", data.employee_id);
    return { ok: true };
  });

export const resetStaffPassword = createServerFn({ method: "POST" })
  .validator((i: { token: string; employee_id: number; password: string }) => ({ token: String(i?.token ?? ""), employee_id: Number(i?.employee_id), password: checkPassword(i?.password) }))
  .handler(async ({ data }) => {
    const { who, db } = await asAdmin(data.token);
    const { data: acc } = await db.from("employee_accounts").select("auth_user_id, session_version, role").eq("employee_id", data.employee_id).maybeSingle();
    if (!acc) throw new Error("Қызметкер табылмады");
    if (acc.role === "owner" && who.role !== "owner") throw new Error("Бұл лауазымды тек бизнес басшысы бере алады");
    const { error } = await db.auth.admin.updateUserById(acc.auth_user_id, { password: data.password });
    if (error) throw new Error("Құпиясөз өзгертілмеді");
    await db.from("employee_accounts").update({ session_version: acc.session_version + 1 }).eq("employee_id", data.employee_id);
    return { ok: true };
  });
