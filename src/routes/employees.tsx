import { t, useLanguage } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, KeyRound, Loader2, Pencil, Plus, Search, UserCheck, UserX } from "lucide-react";
import { AdminOnly } from "@/components/crm/AdminOnly";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { getSessionToken, useSession } from "@/lib/session";
import { createStaff, listStaff, resetStaffPassword, updateStaff, type StaffAccount, type StaffRole } from "@/lib/employees.functions";
import { ageFrom } from "@/lib/staff-logic";

export const Route = createFileRoute("/employees")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: t("Қызметкерлер — Aza Market") },
      { name: "description", content: t("Командаңызды, лауазымдарды және байланыстарды басқару.") },
      { property: "og:title", content: t("Қызметкерлер — Aza Market") },
      { property: "og:description", content: t("Командаңызды, лауазымдарды және байланыстарды басқару.") },
    ],
  }),
  component: () => <AdminOnly><EmployeesPage /></AdminOnly>,
});

type Form = { full_name: string; phone: string; birth_date: string; gender: "male" | "female" | ""; role: StaffRole; start_date: string; active: boolean; username: string; password: string; confirm: string };
const today = () => new Date().toISOString().slice(0, 10);
const blank = (): Form => ({ full_name: "", phone: "", birth_date: "", gender: "", role: "seller", start_date: today(), active: true, username: "", password: "", confirm: "" });
const sel = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";
const msg = (e: unknown) => (e instanceof Error ? t(e.message) : t("қате"));

function EmployeesPage() {
  useLanguage();
  const me = useSession();
  const qc = useQueryClient();
  const list = useServerFn(listStaff);
  const create = useServerFn(createStaff);
  const update = useServerFn(updateStaff);
  const reset = useServerFn(resetStaffPassword);
  const q = useQuery({ queryKey: ["staff"], queryFn: () => list({ data: { token: getSessionToken() ?? "" } }) });
  const [search, setSearch] = useState("");
  const [roleF, setRoleF] = useState<"" | StaffRole>("");
  const [statusF, setStatusF] = useState<"" | "on" | "off">("");
  const [edit, setEdit] = useState<{ id: number | null; form: Form } | null>(null);
  const [view, setView] = useState<StaffAccount | null>(null);
  const [pwFor, setPwFor] = useState<StaffAccount | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pw, setPw] = useState({ a: "", b: "" });

  const rows = useMemo(() => (q.data ?? []).filter((r) =>
    (!roleF || r.role === roleF) && (!statusF || r.active === (statusF === "on")) &&
    `${r.employee_id} ${r.full_name} ${r.username} ${r.phone}`.toLowerCase().includes(search.toLowerCase())), [q.data, search, roleF, statusF]);
  const refresh = () => qc.invalidateQueries({ queryKey: ["staff"] });
  const token = () => getSessionToken() ?? "";

  const openEdit = (r: StaffAccount) => { setErr(""); setEdit({ id: r.employee_id, form: { ...blank(), full_name: r.full_name, phone: r.phone, birth_date: r.birth_date ?? "", gender: r.gender ?? "", role: r.role, start_date: r.start_date, active: r.active, username: r.username } }); };
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setEdit((e) => e && { ...e, form: { ...e.form, [k]: v } });

  const save = async () => {
    if (!edit) return;
    const f = edit.form;
    if (!f.full_name.trim() || !f.phone.trim() || !f.birth_date || !f.username.trim()) return setErr(t("Барлық міндетті өрістерді толтырыңыз"));
    if (edit.id === null) {
      if (f.password.length < 8) return setErr(t("Құпиясөз кемінде 8 таңба болуы керек"));
      if (f.password !== f.confirm) return setErr(t("Құпиясөздер сәйкес емес"));
    }
    const employee = { ...f, gender: f.gender || null };
    setBusy(true); setErr("");
    try {
      if (edit.id === null) {
        const r = await create({ data: { token: token(), employee, password: f.password } });
        toast.success(t("Қызметкер тіркелді") + ` · ID #${r.employee_id}`);
      } else {
        await update({ data: { token: token(), employee_id: edit.id, employee } });
        toast.success(t("Сақталды"));
      }
      setEdit(null); refresh();
    } catch (e) { setErr(msg(e)); } finally { setBusy(false); }
  };

  const toggle = async (r: StaffAccount) => {
    try {
      await update({ data: { token: token(), employee_id: r.employee_id, employee: { ...r, birth_date: r.birth_date ?? "", active: !r.active } } });
      toast.success(r.active ? t("Аккаунт өшірілді") : t("Аккаунт қосылды")); refresh();
    } catch (e) { toast.error(msg(e)); }
  };

  const savePw = async () => {
    if (!pwFor) return;
    if (pw.a.length < 8) return setErr(t("Құпиясөз кемінде 8 таңба болуы керек"));
    if (pw.a !== pw.b) return setErr(t("Құпиясөздер сәйкес емес"));
    setBusy(true); setErr("");
    try { await reset({ data: { token: token(), employee_id: pwFor.employee_id, password: pw.a } }); toast.success(t("Жаңа құпиясөз берілді")); setPwFor(null); }
    catch (e) { setErr(msg(e)); } finally { setBusy(false); }
  };

  const roleLabel = (r: StaffRole) => (r === "admin" ? t("Администратор") : t("Сатушы"));
  const f = edit?.form;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("Қызметкерлер")}</h1>
          <p className="text-sm text-muted-foreground">{rows.length} / {q.data?.length ?? 0}</p>
        </div>
        <Button onClick={() => { setErr(""); setShowPw(false); setEdit({ id: null, form: blank() }); }}><Plus className="h-4 w-4" />{t("Жаңа қызметкерді тіркеу")}</Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Іздеу")} className="pl-9" />
        </div>
        <select value={roleF} onChange={(e) => setRoleF(e.target.value as never)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option value="">{t("Барлық лауазым")}</option><option value="admin">{t("Администратор")}</option><option value="seller">{t("Сатушы")}</option>
        </select>
        <select value={statusF} onChange={(e) => setStatusF(e.target.value as never)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option value="">{t("Барлық күй")}</option><option value="on">{t("Белсенді")}</option><option value="off">{t("Белсенді емес")}</option>
        </select>
      </div>

      {q.isLoading ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" /> : q.error ? <p className="text-destructive">{msg(q.error)}</p> : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground"><tr className="border-b border-border">
              <th className="p-3">ID</th><th className="p-3">{t("Аты-жөні")}</th><th className="p-3">{t("Логин")}</th><th className="p-3">{t("Лауазым")}</th><th className="p-3">{t("Телефон")}</th><th className="p-3">{t("Күйі")}</th><th className="p-3" />
            </tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.employee_id} className="border-b border-border last:border-0">
                <td className="p-3 text-muted-foreground">#{r.employee_id}</td>
                <td className="p-3"><button className="font-semibold hover:underline" onClick={() => setView(r)}>{r.full_name}</button></td>
                <td className="p-3">{r.username}</td>
                <td className="p-3">{roleLabel(r.role)}</td>
                <td className="p-3">{r.phone || "—"}</td>
                <td className="p-3"><Badge variant={r.active ? "default" : "secondary"}>{r.active ? t("Белсенді") : t("Белсенді емес")}</Badge></td>
                <td className="p-3"><div className="flex justify-end gap-1">
                  <Button size="icon" variant="ghost" aria-label={t("Өңдеу")} onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label={t("Жаңа құпиясөз беру")} onClick={() => { setErr(""); setPw({ a: "", b: "" }); setPwFor(r); }}><KeyRound className="h-4 w-4" /></Button>
                  {r.employee_id !== me?.employee_id && <Button size="icon" variant="ghost" aria-label={r.active ? t("Өшіру") : t("Қосу")} onClick={() => toggle(r)}>{r.active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}</Button>}
                </div></td>
              </tr>))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{view?.full_name}</DialogTitle><DialogDescription>ID #{view?.employee_id}</DialogDescription></DialogHeader>
          {view && <dl className="grid grid-cols-2 gap-3 text-sm">
            {[[t("Логин"), view.username], [t("Лауазым"), roleLabel(view.role)], [t("Телефон"), view.phone || "—"], [t("Туған күні"), view.birth_date ?? "—"],
              [t("Жасы"), view.birth_date ? String(ageFrom(view.birth_date)) : "—"], [t("Жынысы"), view.gender === "male" ? t("Ер") : view.gender === "female" ? t("Әйел") : "—"],
              [t("Жұмысқа кірген күні"), view.start_date], [t("Күйі"), view.active ? t("Белсенді") : t("Белсенді емес")]].map(([k, v]) => (
              <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>))}
          </dl>}
        </DialogContent>
      </Dialog>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{edit?.id === null ? t("Жаңа қызметкерді тіркеу") : t("Қызметкерді өңдеу")}</DialogTitle></DialogHeader>
          {f && <div className="space-y-5">
            <section className="grid gap-3 sm:grid-cols-2">
              <h3 className="font-semibold sm:col-span-2">{t("Жеке ақпарат")}</h3>
              <div className="sm:col-span-2"><Label>{t("Аты-жөні")} *</Label><Input value={f.full_name} onChange={(e) => set("full_name", e.target.value)} maxLength={100} /></div>
              <div><Label>{t("Телефон")} *</Label><Input value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+7 700 000 00 00" maxLength={30} /></div>
              <div><Label>{t("Жынысы")}</Label><select className={sel} value={f.gender} onChange={(e) => set("gender", e.target.value as never)}><option value="">—</option><option value="male">{t("Ер")}</option><option value="female">{t("Әйел")}</option></select></div>
              <div><Label>{t("Туған күні")} *</Label><Input type="date" max={today()} value={f.birth_date} onChange={(e) => set("birth_date", e.target.value)} /></div>
              <div><Label>{t("Жасы")}</Label><Input readOnly value={f.birth_date ? ageFrom(f.birth_date) : ""} className="bg-muted" /></div>
            </section>
            <section className="grid gap-3 sm:grid-cols-2">
              <h3 className="font-semibold sm:col-span-2">{t("Жұмыс ақпараты")}</h3>
              <div><Label>{t("Қызметкер ID")}</Label><Input readOnly value={edit?.id === null ? t("Автоматты түрде беріледі") : `#${edit?.id}`} className="bg-muted" /></div>
              <div><Label>{t("Лауазым")}</Label><select className={sel} value={f.role} disabled={edit?.id === me?.employee_id} onChange={(e) => set("role", e.target.value as StaffRole)}><option value="seller">{t("Сатушы")}</option><option value="admin">{t("Администратор")}</option></select></div>
              <div><Label>{t("Жұмысқа кірген күні")}</Label><Input type="date" value={f.start_date} onChange={(e) => set("start_date", e.target.value)} /></div>
              <div><Label>{t("Күйі")}</Label><select className={sel} value={f.active ? "on" : "off"} disabled={edit?.id === me?.employee_id} onChange={(e) => set("active", e.target.value === "on")}><option value="on">{t("Белсенді")}</option><option value="off">{t("Белсенді емес")}</option></select></div>
            </section>
            <section className="grid gap-3 sm:grid-cols-2">
              <h3 className="font-semibold sm:col-span-2">{t("Кіру деректері")}</h3>
              <div className="sm:col-span-2"><Label>{t("Логин")} *</Label><Input value={f.username} autoCapitalize="none" onChange={(e) => set("username", e.target.value.toLowerCase())} placeholder="aigerim" maxLength={32} /></div>
              {edit?.id === null && <>
                <div><Label>{t("Құпиясөз")} *</Label><div className="relative"><Input type={showPw ? "text" : "password"} value={f.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" className="pr-10" />
                  <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={t("Құпиясөзді көрсету")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground">{showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></div>
                <div><Label>{t("Құпиясөзді растау")} *</Label><Input type={showPw ? "text" : "password"} value={f.confirm} onChange={(e) => set("confirm", e.target.value)} autoComplete="new-password" /></div>
              </>}
            </section>
            {err && <p role="alert" className="text-sm font-medium text-destructive">{err}</p>}
          </div>}
          <DialogFooter><Button onClick={save} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{edit?.id === null ? t("Қызметкерді тіркеу") : t("Сақтау")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!pwFor} onOpenChange={(o) => !o && setPwFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("Жаңа құпиясөз беру")}</DialogTitle><DialogDescription>{pwFor?.full_name} · {pwFor?.username}</DialogDescription></DialogHeader>
          <div className="space-y-3">
            <div><Label>{t("Жаңа құпиясөз")}</Label><Input type="password" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} autoComplete="new-password" /></div>
            <div><Label>{t("Құпиясөзді растау")}</Label><Input type="password" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} autoComplete="new-password" /></div>
            {err && <p role="alert" className="text-sm font-medium text-destructive">{err}</p>}
          </div>
          <DialogFooter><Button onClick={savePw} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{t("Сақтау")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
