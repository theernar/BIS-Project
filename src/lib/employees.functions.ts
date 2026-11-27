import { createServerFn } from "@tanstack/react-start";

export type StaffRole = "admin" | "seller" | "executive";
const MANAGER = (r: string) => r === "admin" || r === "executive";
export type StaffAccount = {
  employee_id: number; full_name: string; username: string; role: StaffRole; active: boolean;
  phone: string; birth_date: string | null; gender: "male" | "female" | null; start_date: string; photo_url?: string | null;
};
type Base = { full_name: string; phone: string; birth_date: string; gender: "male" | "female" | null; role: StaffRole; start_date: string; active: boolean; username: string };

const PHOTO_BUCKET = "employee-photos";
const USER_RE = /^[a-z0-9._-]{3,32}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const POSITION: Record<StaffRole, string> = { admin: "Администратор", seller: "Сатушы", executive: "Бизнестің бас басшысы" };

function clean(i: Partial<Base>): Base {
  const v: Base = {
    full_name: String(i.full_name ?? "").trim().slice(0, 100),
    phone: String(i.phone ?? "").trim().slice(0, 30),
    birth_date: String(i.birth_date ?? ""),
    gender: i.gender === "male" || i.gender === "female" ? i.gender : null,
    role: i.role === "admin" || i.role === "executive" ? i.role : "seller",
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
  if (!MANAGER(who.role)) throw new Error("Бұл әрекетті тек әкімші жасай алады");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { who, db: supabaseAdmin as any };
}

export const listStaff = createServerFn({ method: "POST" })
  .validator((i: { token: string }) => ({ token: String(i?.token ?? "") }))
  .handler(async ({ data }) => {
    const { db } = await asAdmin(data.token);
    const [{ data: accs, error }, { data: emps }] = await Promise.all([
      db.from("employee_accounts").select("employee_id, username, role, active, phone, birth_date, gender, start_date, photo_path").order("employee_id"),
      db.from("employees").select("employee_id, full_name"),
    ]);
    if (error) throw new Error(error.message);
    const names = new Map((emps ?? []).map((e: { employee_id: number; full_name: string }) => [e.employee_id, e.full_name]));
    const paths = (accs ?? []).map((a: { photo_path: string | null }) => a.photo_path).filter(Boolean) as string[];
    const urls = new Map<string, string>();
    if (paths.length) {
      const { data: signed } = await db.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600);
      for (const x of signed ?? []) if (x.path && x.signedUrl) urls.set(x.path, x.signedUrl);
    }
    return (accs ?? []).map(({ photo_path, ...a }: Omit<StaffAccount, "full_name"> & { photo_path: string | null }) => ({ ...a, photo_url: photo_path ? urls.get(photo_path) ?? null : null, full_name: names.get(a.employee_id) ?? a.username })) as StaffAccount[];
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
      const { notifyNewEmployee } = await import('./push.functions');
      await notifyNewEmployee(db, employee_id, e.full_name, POSITION[e.role]);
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
    if (data.employee_id === who.employee_id && (!MANAGER(e.role) || !e.active)) throw new Error("Өз рөліңізді немесе күйіңізді өзгерте алмайсыз");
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
    const { db } = await asAdmin(data.token);
    const { data: acc } = await db.from("employee_accounts").select("auth_user_id, session_version").eq("employee_id", data.employee_id).maybeSingle();
    if (!acc) throw new Error("Қызметкер табылмады");
    const { error } = await db.auth.admin.updateUserById(acc.auth_user_id, { password: data.password });
    if (error) throw new Error("Құпиясөз өзгертілмеді");
    await db.from("employee_accounts").update({ session_version: acc.session_version + 1 }).eq("employee_id", data.employee_id);
    return { ok: true };
  });

export const deleteStaff = createServerFn({ method: "POST" })
  .validator((i: { token: string; employee_id: number }) => ({ token: String(i?.token ?? ""), employee_id: Number(i?.employee_id) }))
  .handler(async ({ data }) => {
    const { who, db } = await asAdmin(data.token);
    if (!Number.isInteger(data.employee_id)) throw new Error("Қызметкер табылмады");
    if (data.employee_id === who.employee_id) throw new Error("Өз аккаунтыңызды өшіре алмайсыз");
    const { data: acc } = await db.from("employee_accounts").select("auth_user_id, photo_path").eq("employee_id", data.employee_id).maybeSingle();
    if (!acc) throw new Error("Қызметкер табылмады");
    // Removing the account row revokes sign-in immediately (verifyToken rechecks it on every call).
    const { error } = await db.from("employee_accounts").delete().eq("employee_id", data.employee_id);
    if (error) throw new Error("Қызметкер өшірілмеді");
    const { error: authErr } = await db.auth.admin.deleteUser(acc.auth_user_id);
    if (authErr) console.error("deleteStaff auth", authErr.message);
    if (acc.photo_path) await db.storage.from(PHOTO_BUCKET).remove([acc.photo_path]);
    // The employees row stays so historical sales and reports keep the name.
    return { ok: true };
  });

const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const setStaffPhoto = createServerFn({ method: "POST" })
  .validator((i: { token: string; employee_id: number; dataUrl: string | null }) => ({ token: String(i?.token ?? ""), employee_id: Number(i?.employee_id), dataUrl: i?.dataUrl == null ? null : String(i.dataUrl) }))
  .handler(async ({ data }) => {
    const { db } = await asAdmin(data.token);
    const { data: acc } = await db.from("employee_accounts").select("photo_path").eq("employee_id", data.employee_id).maybeSingle();
    if (!acc) throw new Error("Қызметкер табылмады");
    let path: string | null = null;
    if (data.dataUrl) {
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(data.dataUrl);
      if (!m) throw new Error("Тек JPG, PNG немесе WEBP суреттері");
      const bytes = Uint8Array.from(atob(m[2]!), (c) => c.charCodeAt(0));
      if (bytes.length > 5 * 1024 * 1024) throw new Error("Сурет 5 МБ-тан аспауы керек");
      path = `${data.employee_id}/${Date.now()}.${PHOTO_TYPES[m[1]!]}`;
      const { error } = await db.storage.from(PHOTO_BUCKET).upload(path, bytes, { contentType: m[1], upsert: false });
      if (error) throw new Error("Сурет жүктелмеді");
    }
    const { error } = await db.from("employee_accounts").update({ photo_path: path }).eq("employee_id", data.employee_id);
    if (error) throw new Error(error.message);
    if (acc.photo_path) await db.storage.from(PHOTO_BUCKET).remove([acc.photo_path]);
    return { ok: true };
  });

export const myPhoto = createServerFn({ method: "POST" })
  .validator((i: { token: string }) => ({ token: String(i?.token ?? "") }))
  .handler(async ({ data }) => {
    const { verifyToken } = await import("./session-token.server");
    const who = await verifyToken(data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = supabaseAdmin as any;
    const { data: acc } = await db.from("employee_accounts").select("photo_path").eq("employee_id", who.employee_id).maybeSingle();
    if (!acc?.photo_path) return { url: null as string | null };
    const { data: signed } = await db.storage.from(PHOTO_BUCKET).createSignedUrl(acc.photo_path, 3600);
    return { url: (signed?.signedUrl ?? null) as string | null };
  });
