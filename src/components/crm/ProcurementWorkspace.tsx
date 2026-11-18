import { t, useLanguage, getLanguage } from "@/lib/i18n";
import { useState } from "react";
import { projectedProcurementStock } from "@/lib/procurement-preview";
import { Check, ChevronDown, ChevronUp, ClipboardList, ImagePlus, Package, Plus, Search, Truck, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "./AppShell";
import { Pill } from "./EntityPage";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDB } from "@/lib/crm-store";
import { useSession } from "@/lib/session";
import { saveProcurement, saveReceipt } from "@/lib/procurement-actions";
import { DELIVERY_LABEL, procurementSummary, type DeliveryStatus, type ProcurementDraft, type ProcurementGroup, type ProcurementLine } from "@/lib/procurement-logic";

const dateLabel = (date: string) => new Intl.DateTimeFormat(getLanguage(), { timeZone: "Asia/Almaty", day: "numeric", month: "long", year: "numeric" }).format(new Date(date));
const tone = { pending: "info", partial: "warning", delivered: "success" } as const;

function Photo({ url, name }: { url: string; name: string }) {
  useLanguage();
  const [failed, setFailed] = useState(false);
  return <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">{url && !failed ? <img src={url} alt={name} onError={() => setFailed(true)} className="h-full w-full object-contain" /> : <ImagePlus aria-label={t("Сурет көрсетілмеген")} className="h-5 w-5 text-muted-foreground" />}</div>;
}

export function ProcurementWorkspace() {
  useLanguage();
  const db = useDB();
  const session = useSession();
  const [creating, setCreating] = useState(false);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const groups = [...(db.procurements ?? [])].sort((a, b) => b.procurement_id - a.procurement_id);
  const visible = groups.filter((g) => (filter === "all" || procurementSummary(g).status === filter) && `${g.procurement_id} ${g.created_at} ${g.lines.map((l) => l.name).join(" ")}`.toLowerCase().includes(query.toLowerCase().trim()));
  const summary = groups.reduce((s, g) => { const t = procurementSummary(g); return { pending: s.pending + Number(t.status !== "delivered"), received: s.received + t.received, remaining: s.remaining + t.units - t.received }; }, { pending: 0, received: 0, remaining: 0 });
  const toggle = (id: number) => setExpanded((old) => { const next = new Set(old); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  return <div>
    <PageHeader title={t("Тапсырыстар")} action={<Button variant="lime" size="lg" className="rounded-full" onClick={() => setCreating(true)}><Plus />{t(" Жаңа тапсырыс")}</Button>} />
    <div className="mb-8 grid grid-cols-1 gap-4 border-b border-border py-5 sm:grid-cols-3">
      {[{ label: t("Күтілетін тапсырыстар"), value: summary.pending, Icon: ClipboardList }, { label: t("Қоймаға қабылданды"), value: `${summary.received}${t(" дана")}`, Icon: Package }, { label: t("Жеткізілуі күтілуде"), value: `${summary.remaining}${t(" дана")}`, Icon: Truck }].map(({ label, value, Icon }) => <div key={label} className="flex items-center gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-secondary"><Icon className="h-5 w-5" /></span><div><p className="text-sm text-muted-foreground">{label}</p><p className="text-2xl font-bold">{value}</p></div></div>)}
    </div>
    <div className="mb-5 flex flex-col gap-3 sm:flex-row"><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label={t("Тапсырыстарды іздеу")} placeholder={t("Нөмірі немесе тауар моделі…")} value={query} onChange={(e) => setQuery(e.target.value)} className="h-10 bg-card pl-10" /></div><Select value={filter} onValueChange={setFilter}><SelectTrigger aria-label={t("Жеткізілім мәртебесі")} className="sm:w-60 sm:shrink-0"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("Барлық мәртебелер")}</SelectItem>{Object.entries(DELIVERY_LABEL).map(([key, label]) => <SelectItem key={key} value={key}>{t(label)}</SelectItem>)}</SelectContent></Select></div>
    <div className="space-y-4">{visible.map((group) => <ProcurementCard key={group.procurement_id} group={group} expanded={expanded.has(group.procurement_id)} onToggle={() => toggle(group.procurement_id)} employeeId={session?.employee_id} />)}</div>
    {!visible.length && <div className="flex flex-col items-center gap-3 py-20 text-center"><ClipboardList className="h-10 w-10 text-muted-foreground" /><h2 className="text-lg font-semibold">{groups.length ? t("Тапсырыс табылмады") : t("Толықтыру тапсырыстары жоқ")}</h2>{!groups.length && <Button variant="outline" onClick={() => setCreating(true)}><Plus />{t(" Жаңа тапсырыс")}</Button>}</div>}
    <CreateProcurement open={creating} onClose={() => setCreating(false)} onCreated={(id) => { setExpanded((s) => new Set([...s, id])); setFilter("all"); setQuery(""); }} />
  </div>;
}

function ProcurementCard({ group, expanded, onToggle, employeeId }: { group: ProcurementGroup; expanded: boolean; onToggle: () => void; employeeId: number | undefined }) {
  useLanguage();
  const db = useDB();
  const stats = procurementSummary(group);
  const movements = (db.stock_movements ?? []).filter((m) => m.procurement_id === group.procurement_id).slice().reverse();
  return <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
    <div className="flex flex-wrap items-center gap-4 p-5 sm:p-6"><Button variant="ghost" size="icon" onClick={onToggle} aria-label={`${t("Тапсырыс #")}${group.procurement_id}`} aria-expanded={expanded} title={expanded ? t("Жабу") : t("Ашу")}>{expanded ? <ChevronUp /> : <ChevronDown />}</Button><div className="min-w-0 flex-1"><h2 className="text-lg font-bold">{t("Тапсырыс #")}{group.procurement_id}</h2><p className="text-sm text-muted-foreground">{dateLabel(group.created_at)}</p></div><Pill tone={tone[stats.status]}>{t(DELIVERY_LABEL[stats.status])}</Pill><div className="w-full text-sm text-muted-foreground sm:w-auto sm:text-right"><p>{stats.products}{t(" тауар · ")}{stats.units}{t(" дана")}</p><p className="font-semibold text-foreground">{stats.received} / {stats.units}{t(" қабылданды")}</p></div></div>
    <Progress value={stats.progress} aria-label={`${t("Жеткізілім ")}${stats.progress}%`} className="h-1 rounded-none" />
    {expanded && <div className="border-t border-border px-5 pb-6 pt-5 sm:px-6"><div className="mb-4 flex items-center justify-between gap-3"><h3 className="flex items-center gap-2 font-bold"><Truck className="h-4 w-4" />{t(" Жеткізілімді бақылау")}</h3><span className="text-sm font-semibold">{stats.progress}%</span></div>
      <div className="divide-y divide-border">{group.lines.map((line) => <ReceiptLine key={line.line_id} groupId={group.procurement_id} line={line} employeeId={employeeId} />)}</div>
      {movements.length > 0 && <details className="mt-5 border-t border-border pt-4"><summary className="cursor-pointer text-sm font-semibold">{t("Қойма өзгерістерінің тарихы (")}{movements.length})</summary><ul className="mt-3 space-y-3">{movements.map((m) => <li key={m.movement_id} className="flex flex-wrap justify-between gap-2 text-xs"><div className="min-w-0"><p className="break-words font-medium">{group.lines.find((l) => l.line_id === m.line_id)?.name ?? `#${m.product_id}`}</p><p className="text-muted-foreground">{new Date(m.created_at).toLocaleString("kk-KZ")} · {db.employees.find((e) => e.employee_id === m.employee_id)?.full_name ?? t("Көрсетілмеген")}</p></div><p className={m.delta > 0 ? "font-semibold text-success-foreground" : "font-semibold text-warning-foreground"}>{m.delta > 0 ? "+" : ""}{m.delta}{t(" дана · ")}{m.stock_before} → {m.stock_after}</p></li>)}</ul></details>}
    </div>}
  </article>;
}

function ReceiptLine({ groupId, line, employeeId }: { groupId: number; line: ProcurementLine; employeeId: number | undefined }) {
  useLanguage();
  const [value, setValue] = useState<string | null>(null);
  const actual = value ?? String(line.received);
  const apply = (qty: number) => {
    if (employeeId === undefined) return;
    const error = saveReceipt(groupId, line.line_id, qty, employeeId);
    if (error) { toast.error(error); return; }
    setValue(null);
    toast.success(t("Қабылданған саны сақталды"));
  };
  const status: DeliveryStatus = line.received === 0 ? "pending" : line.received === line.quantity ? "delivered" : "partial";
  return <div className="grid items-center gap-4 py-4 lg:grid-cols-[minmax(0,1fr)_auto]">
    <div className="flex min-w-0 items-center gap-3"><Checkbox aria-label={`${line.name}${t(" толық қабылданды")}`} checked={status === "delivered" ? true : status === "partial" ? "indeterminate" : false} onCheckedChange={(checked) => apply(checked ? line.quantity : 0)} /><Photo url={line.image_url} name={line.name} /><div className="min-w-0"><p className="break-words font-semibold">{line.name}</p><p className="text-xs text-muted-foreground">{t("Тапсырыс: ")}{line.quantity}{t(" дана · ")}<span className={status === "delivered" ? "text-success-foreground" : ""}>{t(DELIVERY_LABEL[status])}</span></p></div></div>
    <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (!actual.trim()) { toast.error(t("Алынған санын енгізіңіз")); return; } apply(Number(actual)); }}><div className="min-w-0 flex-1 lg:w-36"><Label htmlFor={`received-${groupId}-${line.line_id}`} className="mb-1.5 block text-xs">{t("Нақты алынған жалпы саны")}</Label><Input id={`received-${groupId}-${line.line_id}`} type="number" min={0} max={line.quantity} step={1} value={actual} onChange={(e) => setValue(e.target.value)} /></div><Button type="submit" variant="outline" disabled={actual === String(line.received)} title={t("Қабылданған санын сақтау")} aria-label={`${line.name}${t(" санын сақтау")}`}><Check />{t(" Сақтау")}</Button></form>
  </div>;
}

function CreateProcurement({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: number) => void }) {
  useLanguage();
  const db = useDB();
  const session = useSession();
  const [drafts, setDrafts] = useState<ProcurementDraft[]>([]);
  const [search, setSearch] = useState("");
  const [newModel, setNewModel] = useState(false);
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [imageValid, setImageValid] = useState(false);
  const reset = () => { setDrafts([]); setSearch(""); setNewModel(false); setName(""); setImage(""); setImageValid(false); };
  const close = () => { reset(); onClose(); };
  const results = db.products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  const imageChanged = (url: string) => { setImageValid(false); setImage(url); };
  const upload = (file?: File) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 2 * 1024 * 1024) { toast.error(t("PNG, JPG, WEBP немесе GIF суретін таңдаңыз (2 МБ-тан кіші)")); return; }
    const reader = new FileReader();
    reader.onload = () => imageChanged(String(reader.result));
    reader.readAsDataURL(file);
  };
  const addNew = () => {
    if (!name.trim() || !imageValid) { toast.error(t("Нақты модель атауын және ашылатын суретін енгізіңіз")); return; }
    if (db.products.some((p) => p.name.trim().toLowerCase() === name.trim().toLowerCase()) || drafts.some((d) => d.name?.toLowerCase() === name.trim().toLowerCase())) { toast.error(t("Бұл модель бар — каталогтан таңдаңыз")); return; }
    setDrafts((d) => [...d, { name: name.trim(), image_url: image, quantity: 1 }]); setName(""); setImage(""); setImageValid(false); setNewModel(false);
  };
  const save = () => {
    if (!session) return;
    const result = saveProcurement(drafts, session.employee_id);
    if ("error" in result) { toast.error(result.error); return; }
    onCreated(result.procurement_id); close(); toast.success(t("Толықтыру тапсырысы құрылды"));
  };
  return <Dialog open={open} onOpenChange={(o) => !o && close()}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>{t("Жаңа толықтыру тапсырысы")}</DialogTitle><DialogDescription>{dateLabel(new Date().toISOString())} · {session?.full_name}</DialogDescription></DialogHeader>
    <div className="flex flex-wrap gap-2 border-b border-border pb-3"><Button variant={!newModel ? "secondary" : "ghost"} onClick={() => setNewModel(false)}><Search />{t(" Барлық тауарлар")}</Button><Button variant={newModel ? "secondary" : "ghost"} onClick={() => setNewModel(true)}><Plus />{t(" Жаңа модель")}</Button></div>
    {!newModel ? <div><Label htmlFor="catalog-search">{t("Тауардың нақты моделі")}</Label><Input id="catalog-search" className="mt-2" placeholder={t("Модель атауы бойынша іздеу…")} value={search} onChange={(e) => setSearch(e.target.value)} /><div className="mt-2 max-h-52 overflow-y-auto divide-y divide-border">{results.map((p) => { const selected = drafts.some((d) => d.product_id === p.product_id); return <div key={p.product_id} className="flex items-center gap-3 py-2"><Photo url={p.image_url} name={p.name} /><div className="min-w-0 flex-1"><p className="break-words text-sm font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{t("Қазіргі қор: ")}{p.stock_qty}{t(" дана")}</p></div><Button size="icon" variant="ghost" disabled={selected} aria-label={`${p.name}${t(" қосу")}`} title={selected ? t("Таңдалды") : t("Қосу")} onClick={() => setDrafts((d) => [...d, { product_id: p.product_id, quantity: 1 }])}>{selected ? <Check /> : <Plus />}</Button></div>; })}{!results.length && <p className="py-5 text-sm text-muted-foreground">{t("Тауар табылмады")}</p>}</div></div> : <div className="space-y-3"><div><Label htmlFor="new-model-name">{t("Нақты модель атауы")}</Label><Input id="new-model-name" maxLength={120} className="mt-2" value={name} onChange={(e) => setName(e.target.value)} /></div><div><Label htmlFor="new-model-image">{t("Модель суретінің сілтемесі")}</Label><Input id="new-model-image" className="mt-2" type="url" value={image.startsWith("data:") ? "" : image} onChange={(e) => imageChanged(e.target.value)} /></div><div className="flex items-center gap-3"><Label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"><ImagePlus className="h-4 w-4" />{t(" Сурет жүктеу")}<input aria-label={t("Жаңа модель суреті")} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} /></Label>{image && <img key={image} src={image} alt={t("Жаңа модель суреті")} className="h-16 w-16 rounded-lg object-contain" onLoad={() => setImageValid(true)} onError={() => setImageValid(false)} />}</div><Button variant="outline" onClick={addNew} disabled={!name.trim() || !imageValid}><Plus />{t(" Тапсырысқа қосу")}</Button></div>}
    {drafts.length > 0 && <section className="border-t border-border pt-4"><h3 className="mb-2 font-semibold">{t("Таңдалған тауарлар (")}{drafts.length})</h3><div className="divide-y divide-border">{drafts.map((d, index) => { const p = db.products.find((p) => p.product_id === d.product_id); const model = p?.name ?? d.name ?? ""; return <div key={d.product_id ?? d.name} className="flex flex-wrap items-center gap-3 py-3"><Photo url={p?.image_url ?? d.image_url ?? ""} name={model} /><span className="min-w-0 flex-1 break-words text-sm font-medium">{model}</span><div className="flex flex-wrap items-center gap-3"><div><Label htmlFor={`requested-${index}`} className="mb-1 block text-xs">{t("Тапсырыс саны")}</Label><Input id={`requested-${index}`} aria-label={`${model}${t(" тапсырыс саны")}`} type="number" min={1} step={1} value={d.quantity || ""} onChange={(e) => setDrafts((old) => old.map((row, i) => i === index ? { ...row, quantity: Number(e.target.value) } : row))} className="w-20" /></div>{p && <div className="text-xs"><p className="text-muted-foreground">{t("Қазіргі қор: ")}{p.stock_qty}{t(" дана")}</p><p aria-label={`${model}${t(" уақытша жалпы саны")}`} className="mt-1 font-semibold">{t("Тапсырыспен бірге: ")}{projectedProcurementStock(p.stock_qty, d.quantity)}{t(" дана")}</p></div>}</div><Button size="icon" variant="ghost" title={t("Алып тастау")} aria-label={`${model}${t(" алып тастау")}`} onClick={() => setDrafts((old) => old.filter((_, i) => i !== index))}><X /></Button></div>; })}</div></section>}
    <DialogFooter><Button variant="outline" onClick={close}>{t("Бас тарту")}</Button><Button variant="lime" onClick={save} disabled={!drafts.length}>{t("Тапсырыс құру")}</Button></DialogFooter>
  </DialogContent></Dialog>;
}
