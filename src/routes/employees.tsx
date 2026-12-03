import { t, useLanguage } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Briefcase, CalendarDays, Camera, Hash, Phone, Eye, EyeOff, KeyRound, Trash2, Loader2, Pencil, Plus, Search } from "lucide-react";
import { AdminOnly } from "@/components/crm/AdminOnly";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { getSessionToken, useSession } from "@/lib/session";
import { createStaff, deleteStaff, listStaff, resetStaffPassword, setStaffPhoto, updateStaff, type StaffAccount, type StaffRole } from "@/lib/employees.functions";
import { storeToday } from "@/lib/crm-logic";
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

type Form = { full_name: string; phone: string; birth_date: string; gender: "male" | "female" | ""; role: StaffRole; start_date: string; active: boolean; username: string; password: string; confirm: string; photo: string | null; photoChanged: boolean };
const today = () => storeToday();
const blank = (): Form => ({ full_name: "", phone: "", birth_date: "", gender: "", role: "seller", start_date: today(), active: true, username: "", password: "", confirm: "", photo: null, photoChanged: false });
const fieldCls = "h-11 rounded-xl";
const brandBtn = "h-10 rounded-xl bg-accent px-4 font-semibold text-accent-foreground shadow-glow transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent hover:brightness-95 active:translate-y-0 active:scale-[0.98]";
function Pick({ value, onChange, items, disabled, className }: { value: string; onChange: (v: string) => void; items: [string, string][]; disabled?: boolean; className?: string }) {
  return (
    <Select value={value} onValueChange={onChange} disabled={!!disabled}>
      <SelectTrigger className={className}><SelectValue /></SelectTrigger>
      <SelectContent>{items.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
    </Select>
  );
}
function Avatar({ src, name, className }: { src?: string | null | undefined; name: string; className: string }) {
  return src ? <img src={src} alt={name} className={`${className} shrink-0 object-cover`} />
    : <span className={`${className} grid shrink-0 place-items-center bg-accent font-bold text-accent-foreground`}>{name[0] ?? "?"}</span>;
}
function readPhoto(file: File): Promise<string> {
  // Downscale to keep uploads small; output JPEG.
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const max = 512, k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src); resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => reject(new Error("bad image"));
    img.src = URL.createObjectURL(file);
  });
}
function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <div className={`space-y-2 ${wide ? "sm:col-span-2" : ""}`}><Label className="text-[0.8rem] font-semibold text-foreground/75">{label}</Label>{children}</div>;
}
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-background/60 p-5">
      <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-muted-foreground">{title}</h3>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}
const msg = (e: unknown) => (e instanceof Error ? t(e.message) : t("қате"));

function EmployeesPage() {
  useLanguage();
  const me = useSession();
  const qc = useQueryClient();
  const list = useServerFn(listStaff);
  const create = useServerFn(createStaff);
  const update = useServerFn(updateStaff);
  const savePhoto = useServerFn(setStaffPhoto);
  const reset = useServerFn(resetStaffPassword);
  const remove = useServerFn(deleteStaff);
  const [delFor, setDelFor] = useState<StaffAccount | null>(null);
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

  const openEdit = (r: StaffAccount) => { setErr(""); setEdit({ id: r.employee_id, form: { ...blank(), full_name: r.full_name, phone: r.phone, birth_date: r.birth_date ?? "", gender: r.gender ?? "", role: r.role, start_date: r.start_date, active: r.active, username: r.username, photo: r.photo_url ?? null } }); };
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
        if (f.photoChanged && f.photo) await savePhoto({ data: { token: token(), employee_id: r.employee_id, dataUrl: f.photo } }).catch(() => toast.error(t("Сурет жүктелмеді")));
        toast.success(t("Қызметкер тіркелді"));
      } else {
        await update({ data: { token: token(), employee_id: edit.id, employee } });
        if (f.photoChanged) await savePhoto({ data: { token: token(), employee_id: edit.id, dataUrl: f.photo } });
        toast.success(t("Сақталды"));
      }
      setEdit(null); refresh();
    } catch (e) { setErr(msg(e)); } finally { setBusy(false); }
  };

  const doDelete = async () => {
    if (!delFor) return;
    setBusy(true);
    try {
      await remove({ data: { token: token(), employee_id: delFor.employee_id } });
      qc.setQueryData<StaffAccount[]>(["staff"], (d) => d?.filter((x) => x.employee_id !== delFor.employee_id));
      toast.success(t("Қызметкер өшірілді")); setDelFor(null); refresh();
    } catch (e) { toast.error(msg(e)); } finally { setBusy(false); }
  };

  const savePw = async () => {
    if (!pwFor) return;
    if (pw.a.length < 8) return setErr(t("Құпиясөз кемінде 8 таңба болуы керек"));
    if (pw.a !== pw.b) return setErr(t("Құпиясөздер сәйкес емес"));
    setBusy(true); setErr("");
    try { await reset({ data: { token: token(), employee_id: pwFor.employee_id, password: pw.a } }); toast.success(t("Жаңа құпиясөз берілді")); setPwFor(null); }
    catch (e) { setErr(msg(e)); } finally { setBusy(false); }
  };

  const roleLabel = (r: StaffRole) => (r === "admin" ? t("Администратор") : r === "executive" ? t("Бизнестің бас басшысы") : t("Сатушы"));
  const order = (q.data ?? []).map((x) => x.employee_id).sort((x, y) => x - y);
  const displayId = (id: number) => order.indexOf(id) + 1;
  const f = edit?.form;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("Қызметкерлер")}</h1>
        <p className="text-sm text-muted-foreground">{rows.length} / {q.data?.length ?? 0}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("Іздеу")} className="h-10 rounded-xl pl-9" />
        </div>
        <Pick className="h-10 w-auto min-w-[9.5rem] text-[0.8rem]" value={roleF || "all"} onChange={(v) => setRoleF(v === "all" ? "" : (v as StaffRole))}
          items={[["all", t("Барлық лауазым")], ["admin", t("Администратор")], ["seller", t("Сатушы")], ["executive", t("Бизнестің бас басшысы")]]} />
        <Pick className="h-10 w-auto min-w-[8.5rem] text-[0.8rem]" value={statusF || "all"} onChange={(v) => setStatusF(v === "all" ? "" : (v as "on" | "off"))}
          items={[["all", t("Барлық күй")], ["on", t("Белсенді")], ["off", t("Белсенді емес")]]} />
        <Button className={brandBtn} onClick={() => { setErr(""); setShowPw(false); setEdit({ id: null, form: blank() }); }}><Plus className="h-4 w-4" />{t("Жаңа қызметкерді тіркеу")}</Button>
      </div>

      {q.isLoading ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" /> : q.error ? <p className="text-destructive">{msg(q.error)}</p> : (
        rows.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">{t("Ешнәрсе табылмады")}</p> :
        <div className="flex flex-col gap-3">{rows.map((r) => (
          <article key={r.employee_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-4 rounded-[22px] border border-border/70 bg-card px-4 py-4 shadow-soft transition hover:shadow-md sm:px-6 lg:grid-cols-[minmax(0,1.6fr)_4.5rem_minmax(0,1fr)_minmax(0,1.15fr)_8.5rem_9.5rem] lg:gap-x-6 lg:px-7 lg:py-5">
            <div className="flex min-w-0 items-center gap-4 lg:border-r lg:border-border/70 lg:pr-6">
              <Avatar src={r.photo_url} name={r.full_name} className="h-14 w-14 rounded-full text-xl sm:h-16 sm:w-16" />
              <div className="min-w-0">
                <button className="block max-w-full truncate text-left font-display text-[18px] font-semibold leading-tight tracking-tight hover:underline sm:text-[19px]" onClick={() => setView(r)}>{r.full_name}</button>
                <p className="mt-0.5 truncate text-[14px] text-muted-foreground">{roleLabel(r.role)}</p>
              </div>
            </div>
            <span className={`shrink-0 justify-self-end rounded-full px-3 py-1.5 text-[13px] font-semibold lg:order-5 lg:justify-self-start ${r.active ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"}`}>
              <span className={`mr-1.5 inline-block h-2 w-2 rounded-full align-middle ${r.active ? "bg-success-foreground/70" : "bg-muted-foreground"}`} />{r.active ? t("Белсенді") : t("Белсенді емес")}
            </span>
            <dl className="col-span-2 grid grid-cols-3 gap-3 lg:contents">
              {[[Briefcase, t("Лауазым"), roleLabel(r.role)], [Phone, t("Телефон"), r.phone || "—"], [CalendarDays, t("Жұмысқа кірген күні"), r.start_date]].map(([Icon, label, value], i) => {
                const I = Icon as typeof Hash;
                return <div key={i} className={`min-w-0 ${["lg:order-2", "lg:order-3", "lg:order-4"][i]} ${i === 1 ? "lg:border-r lg:border-border/70 lg:pr-6" : ""}`}>
                  <dt className="flex items-center gap-1.5 truncate text-[13px] text-muted-foreground"><I className="h-3.5 w-3.5 shrink-0" />{label as string}</dt>
                  <dd className="mt-1 truncate text-[15px] font-semibold sm:text-[16px]">{value as string}</dd>
                </div>;
              })}
            </dl>
            <div className="col-span-2 flex justify-end gap-2 lg:order-6 lg:col-span-1">
              <Button size="icon" variant="ghost" className="h-10 w-10 rounded-full border border-border/70 bg-background/60" aria-label={t("Өңдеу")} onClick={() => openEdit(r)}><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" className="h-10 w-10 rounded-full border border-border/70 bg-background/60" aria-label={t("Жаңа құпиясөз беру")} onClick={() => { setErr(""); setPw({ a: "", b: "" }); setPwFor(r); }}><KeyRound className="h-4 w-4" /></Button>
              {r.employee_id !== me?.employee_id && <Button size="icon" variant="ghost" className="h-10 w-10 rounded-full border border-border/70 bg-background/60" aria-label={t("Қызметкерді өшіру")} onClick={() => setDelFor(r)}><Trash2 className="h-4 w-4 text-destructive" /></Button>}
              {r.employee_id === me?.employee_id && <span aria-hidden className="hidden h-10 w-10 lg:block" />}
            </div>
          </article>))}
        </div>
      )}

      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent>
          <DialogHeader>{view && <Avatar src={view.photo_url} name={view.full_name} className="mb-2 h-20 w-20 rounded-full text-2xl" />}<DialogTitle>{view?.full_name}</DialogTitle><DialogDescription>{view ? roleLabel(view.role) : ""}</DialogDescription></DialogHeader>
          {view && <dl className="grid grid-cols-2 gap-3 text-sm">
            {[[t("Логин"), view.username], [t("Лауазым"), roleLabel(view.role)], [t("Телефон"), view.phone || "—"], [t("Туған күні"), view.birth_date ?? "—"],
              [t("Жасы"), view.birth_date ? String(ageFrom(view.birth_date)) : "—"], [t("Жынысы"), view.gender === "male" ? t("Ер") : view.gender === "female" ? t("Әйел") : "—"],
              [t("Жұмысқа кірген күні"), view.start_date], [t("Күйі"), view.active ? t("Белсенді") : t("Белсенді емес")]].map(([k, v]) => (
              <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>))}
          </dl>}
        </DialogContent>
      </Dialog>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-2xl sm:p-8">
          <DialogHeader><DialogTitle>{edit?.id === null ? t("Жаңа қызметкерді тіркеу") : t("Қызметкерді өңдеу")}</DialogTitle></DialogHeader>
          {f && <div className="space-y-5 pt-2">
            <div className="flex items-center gap-4">
              <Avatar src={f.photo} name={f.full_name || "?"} className="h-20 w-20 rounded-full text-2xl" />
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" className="h-10 rounded-xl" asChild>
                  <label className="cursor-pointer"><Camera className="h-4 w-4" />{f.photo ? t("Суретті ауыстыру") : t("Сурет жүктеу")}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async (e) => {
                      const file = e.target.files?.[0]; e.target.value = "";
                      if (!file) return;
                      if (file.size > 10 * 1024 * 1024) return setErr(t("Сурет 5 МБ-тан аспауы керек"));
                      try { const url = await readPhoto(file); setEdit((x) => x && { ...x, form: { ...x.form, photo: url, photoChanged: true } }); } catch { setErr(t("Тек JPG, PNG немесе WEBP суреттері")); }
                    }} /></label>
                </Button>
                {f.photo && <Button type="button" variant="ghost" className="h-10 rounded-xl text-muted-foreground" onClick={() => setEdit((x) => x && { ...x, form: { ...x.form, photo: null, photoChanged: true } })}><Trash2 className="h-4 w-4" />{t("Суретті өшіру")}</Button>}
              </div>
            </div>
            <Group title={t("Жеке ақпарат")}>
              <Field wide label={`${t("Аты-жөні")} *`}><Input className={fieldCls} value={f.full_name} onChange={(e) => set("full_name", e.target.value)} maxLength={100} /></Field>
              <Field label={`${t("Телефон")} *`}><Input className={fieldCls} value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+7 700 000 00 00" maxLength={30} /></Field>
              <Field label={t("Жынысы")}><Pick className={fieldCls} value={f.gender || "none"} onChange={(v) => set("gender", (v === "none" ? "" : v) as Form["gender"])} items={[["none", "—"], ["male", t("Ер")], ["female", t("Әйел")]]} /></Field>
              <Field label={`${t("Туған күні")} *`}><Input className={fieldCls} type="date" max={today()} value={f.birth_date} onChange={(e) => set("birth_date", e.target.value)} /></Field>
              <Field label={t("Жасы")}><Input readOnly value={f.birth_date ? ageFrom(f.birth_date) : ""} className={`${fieldCls} bg-muted`} /></Field>
            </Group>
            <Group title={t("Жұмыс ақпараты")}>
              <Field label={t("Қызметкер ID")}><Input readOnly value={edit?.id === null ? t("Автоматты түрде беріледі") : `#${displayId(edit?.id ?? 0)}`} className={`${fieldCls} bg-muted`} /></Field>
              <Field label={t("Лауазым")}><Pick className={fieldCls} value={f.role} disabled={edit?.id === me?.employee_id} onChange={(v) => set("role", v as StaffRole)} items={[["seller", t("Сатушы")], ["admin", t("Администратор")], ["executive", t("Бизнестің бас басшысы")]]} /></Field>
              <Field label={t("Жұмысқа кірген күні")}><Input className={fieldCls} type="date" value={f.start_date} onChange={(e) => set("start_date", e.target.value)} /></Field>
              <Field label={t("Күйі")}><Pick className={fieldCls} value={f.active ? "on" : "off"} disabled={edit?.id === me?.employee_id} onChange={(v) => set("active", v === "on")} items={[["on", t("Белсенді")], ["off", t("Белсенді емес")]]} /></Field>
            </Group>
            <Group title={t("Кіру деректері")}>
              <Field wide label={`${t("Логин")} *`}><Input className={fieldCls} value={f.username} autoCapitalize="none" onChange={(e) => set("username", e.target.value.toLowerCase())} placeholder="aigerim" maxLength={32} /></Field>
              {edit?.id === null && <>
                <Field label={`${t("Құпиясөз")} *`}><div className="relative"><Input type={showPw ? "text" : "password"} value={f.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" className={`${fieldCls} pr-10`} />
                  <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={t("Құпиясөзді көрсету")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">{showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></Field>
                <Field label={`${t("Құпиясөзді растау")} *`}><Input className={fieldCls} type={showPw ? "text" : "password"} value={f.confirm} onChange={(e) => set("confirm", e.target.value)} autoComplete="new-password" /></Field>
              </>}
            </Group>
            {err && <p role="alert" className="text-sm font-medium text-destructive">{err}</p>}
          </div>}
          <DialogFooter className="pt-2"><Button className={brandBtn} onClick={save} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{edit?.id === null ? t("Қызметкерді тіркеу") : t("Сақтау")}</Button></DialogFooter>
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
      <Dialog open={!!delFor} onOpenChange={(o) => !o && !busy && setDelFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("Қызметкерді өшіру")}</DialogTitle><DialogDescription>{delFor?.full_name} · {delFor?.username}</DialogDescription></DialogHeader>
          <p className="text-sm text-muted-foreground">{t("Аккаунт біржола өшіріледі, қызметкер жүйеге кіре алмайды. Сатылымдар мен есептер сақталады.")}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDelFor(null)} disabled={busy}>{t("Бас тарту")}</Button>
            <Button variant="destructive" onClick={doDelete} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{t("Өшіру")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
