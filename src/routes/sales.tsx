import { t, useLanguage } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { closeCashRegister, notifyEvent } from "@/lib/push.functions";
import { Ban, CheckCircle2, Eye, LockKeyhole, Pencil, Search, Store, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/crm/AppShell";
import { Pill, statusTone } from "@/components/crm/EntityPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { refreshDB, useDB, waitForSaves } from "@/lib/crm-store";
import { useSession } from "@/lib/session";
import { isLowStock, money, PAYMENT_METHODS, STATUS_LABEL, payLabel, sellerName, type PaymentMethod } from "@/lib/crm-logic";
import { changeSaleStatus, recordSale } from "@/lib/crm-actions";
import { recordStoreOpening } from "@/lib/expense-actions";
import { almatyParts } from "@/lib/opening-logic";

export const Route = createFileRoute("/sales")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: t("Сатулар — Aza Market") },
      { name: "description", content: t("Күнделікті кассаны ашып, сатуларды тіркеу және кассаны жабу.") },
      { property: "og:title", content: t("Сатулар — Aza Market") },
      { property: "og:description", content: t("Күнделікті кассаны ашып, сатуларды тіркеу және кассаны жабу.") },
    ],
  }),
  component: SalesPage,
});


type CashSession = { sellerName: string; date: string; openingId?: string };
const SESSION_KEY = "crm-cash-session";

function loadSession(): CashSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return s?.sellerName && s?.date ? { sellerName: String(s.sellerName), date: String(s.date), ...(s.openingId ? { openingId: String(s.openingId) } : {}) } : null;
  } catch {
    return null;
  }
}

const empty = () => ({ product_id: "", quantity: "1", unit_price: "", payment_method: "Kaspi" as PaymentMethod });

function SalesPage() {
  useLanguage();
  const db = useDB();
  const session = useSession();
  const [cash, setCash] = useState<CashSession | null>(null);
  const closeFn = useServerFn(closeCashRegister);
  const notifyFn = useServerFn(notifyEvent);
  // Notify only after pending saves reached the database.
  const notify = (kind: "open" | "sale", openingId?: string) => {
    const token = session?.token;
    if (!token) return;
    void waitForSaves().then(() => notifyFn({ data: { token, kind, openingId } })).catch(() => {});
  };
  useEffect(() => {
    const stored = loadSession();
    if (stored?.sellerName === session?.full_name) setCash(stored);
  }, [session?.full_name]);

  const openRegister = () => {
    if (!session) return;
    const now = new Date();
    const { date, time } = almatyParts(now);
    const openingId = `${session.employee_id}-${now.getTime()}`;
    const s: CashSession = { sellerName: session.full_name, date, openingId };
    recordStoreOpening({ opening_id: openingId, employee_id: session.employee_id, full_name: session.full_name, date, time, opened_at: now.toISOString() });
    toast.success(t("Касса ашылды"), { description: `${session.full_name} · ${date} · ${time.slice(0, 5)}` });
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } catch {
      /* ignore */
    }
    setCash(s);
    notify("open", openingId);
  };
  const closeRegister = async () => {
    if (!cash || !session?.token) throw new Error(t("Касса табылмады. Жүйеге қайта кіріңіз"));
    if (!navigator.onLine) throw new Error(t("Интернет жоқ. Кассаны жабу үшін қайта қосылыңыз."));
    await waitForSaves();
    // Registers opened on older versions have no opening id; the server restores the record from this id.
    const openingId = cash.openingId ?? `${session.employee_id}-${Date.now() - 1000}`;
    const result = await closeFn({ data: { token: session.token, openingId } });
    if (result.notification === "failed" || result.notification === "not-configured") toast.warning(t("Касса жабылды, бірақ хабарландыру жеткізілмеді."));
    await refreshDB();
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    setCash(null);
  };

  return (
    <div>
      <PageHeader title={t("Сатулар")} />
      {cash ? (
        <Register db={db} cash={cash} sessionEmployeeId={session?.employee_id} onClose={closeRegister} />
      ) : (
        <Welcome name={session?.full_name} onOpen={openRegister} />
      )}
    </div>
  );
}

/* ---------------- Welcome screen: open the daily cash register ---------------- */

function Welcome({ name, onOpen }: { name: string | undefined; onOpen: () => void }) {
  useLanguage();
  const [busy, setBusy] = useState(false);
  const click = () => {
    if (busy || !name) return; // one opening record per click
    setBusy(true);
    onOpen();
  };
  return (
    <div className="relative mx-auto max-w-3xl overflow-hidden rounded-[2rem] border border-border bg-card px-6 py-14 text-center shadow-soft sm:px-12 sm:py-20">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/40 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-banner blur-3xl" />
      <div className="relative flex flex-col items-center">
        <span className="grid h-20 w-20 place-items-center rounded-3xl bg-accent shadow-soft">
          <Store className="h-9 w-9 text-accent-foreground" />
        </span>
        <p className="mt-8 text-xs font-bold uppercase tracking-[0.25em] text-muted-foreground">{t("Aza Market · Касса")}</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{t("Қайырлы таң!")}</h1>
        <p className="mt-3 max-w-md text-lg text-muted-foreground sm:text-xl">{t("Бүгінгі жұмысыңызға сәттілік тілейміз!")}</p>
        {name && (
          <div className="mt-8 inline-flex items-center gap-3 rounded-full border border-border bg-background px-2 py-2 pr-5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground">{name[0]}</span>
            <span className="text-sm font-semibold">{name}</span>
          </div>
        )}
        <Button variant="lime" size="lg" className="mt-8 h-14 rounded-full px-10 text-base font-bold" disabled={busy || !name} onClick={click}>
          <CheckCircle2 className="h-5 w-5" />{t(" Кассаны ашу ")}</Button>
      </div>
    </div>
  );
}

/* ---------------- Open cash register: sale form + history + daily summary ---------------- */

function Register({ db, cash, sessionEmployeeId, onClose }: { db: ReturnType<typeof import("@/lib/crm-store").getDB>; cash: CashSession; sessionEmployeeId: number | undefined; onClose: () => Promise<void> }) {
  useLanguage();
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<number | null>(null);
  const [view, setView] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [closing, setClosing] = useState(false);

  const product = db.products.find((p) => String(p.product_id) === form.product_id);
  const total = (Number(form.quantity) || 0) * (Number(form.unit_price) || 0);

  // Sales of the working date, one row per order item, latest first.
  const rows = useMemo(
    () =>
      db.orders
        .filter((o) => o.payment_method && o.order_date === cash.date)
        .flatMap((o) =>
          db.order_items
            .filter((i) => i.order_id === o.order_id)
            .map((i) => ({
              o,
              i,
              product: db.products.find((p) => p.product_id === i.product_id)?.name ?? `#${i.product_id}`,
              seller: sellerName(db, o),
            })),
        )
        .sort((a, b) => b.o.order_id - a.o.order_id),
    [db, cash.date],
  );
  const visible = rows.filter((r) => `${r.o.order_id} ${r.product} ${r.seller} ${r.o.status}`.toLowerCase().includes(q.trim().toLowerCase()));

  // Daily summary: paid sales only, split by payment method.
  const summary = useMemo(() => {
    const byMethod = new Map<string, number>(PAYMENT_METHODS.map((m) => [m, 0]));
    let totalSum = 0;
    for (const r of rows) {
      if (r.o.status !== "Paid" || !r.o.payment_method) continue;
      const amount = r.i.quantity * r.i.unit_price;
      byMethod.set(r.o.payment_method, (byMethod.get(r.o.payment_method) ?? 0) + amount);
      totalSum += amount;
    }
    return { byMethod, total: totalSum };
  }, [rows]);

  const set = (k: keyof ReturnType<typeof empty>, v: string) =>
    setForm((f) => {
      const n = { ...f, [k]: v };
      if (k === "product_id") {
        const p = db.products.find((p) => String(p.product_id) === v);
        if (p) n.unit_price = String(p.price);
      }
      return n;
    });

  const resolveEmployeeId = (): number | null => {
    const norm = (s: string) => s.trim().toLowerCase();
    const match = db.employees.find((e) => norm(e.full_name) === norm(cash.sellerName));
    return match?.employee_id ?? sessionEmployeeId ?? null;
  };

  const registerSession = useSession();
  const notifyFn = useServerFn(notifyEvent);
  const notify = (kind: "sale") => {
    const token = registerSession?.token;
    if (!token) return;
    void waitForSaves().then(() => notifyFn({ data: { token, kind } })).catch(() => {});
  };
  const submit = () => {
    if (saving) return; // prevent duplicate transactions on double click
    const employee_id = editId
      ? (db.orders.find((o) => o.order_id === editId)?.employee_id ?? resolveEmployeeId())
      : resolveEmployeeId();
    if (!employee_id) {
      toast.error(t("Сатушыны жүйеден табу мүмкін болмады"));
      return;
    }
    const editing = editId ? db.orders.find((o) => o.order_id === editId) : undefined;
    setSaving(true);
    const err = recordSale(
      {
        product_id: Number(form.product_id),
        quantity: Number(form.quantity),
        employee_id,
        unit_price: Number(form.unit_price),
        payment_method: form.payment_method,
        sale_date: editing?.order_date ?? cash.date,
        seller_name: editing?.seller_name ?? cash.sellerName,
      },
      editId ?? undefined,
    );
    setSaving(false);
    if (err) {
      toast.error(err);
      return;
    }
    if (!editId) notify("sale");
    toast.success(editId ? `#${editId}${t(" сату жаңартылды")}` : t("Сату сақталды"), { description: `${form.quantity} × ${product?.name} — ${money(total)}` });
    setEditId(null);
    setForm(empty());
  };

  const startEdit = (id: number) => {
    const o = db.orders.find((o) => o.order_id === id);
    const i = db.order_items.find((i) => i.order_id === id);
    if (!o || !i) return;
    setEditId(id);
    setForm({ product_id: String(i.product_id), quantity: String(i.quantity), unit_price: String(i.unit_price), payment_method: o.payment_method ?? "Kaspi" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const changeStatus = (id: number, s: "Cancelled" | "Refunded") => {
    if (!confirm(`#${id}${t(" сатуын ")}${s === "Cancelled" ? t("болдырмау") : t("қайтару")}${t(" керек пе? Қор қалпына келтіріледі.")}`)) return;
    const err = changeSaleStatus(id, s);
    if (err) toast.error(err);
    else toast.success(`#${id}${t(" сату: ")}${t(STATUS_LABEL[s]).toLowerCase()}${t(" — қор қалпына келтірілді")}`);
  };

  const closeCash = async () => {
    if (closing) return;
    setClosing(true);
    setConfirmClose(false);
    try {
      await onClose();
      toast.success(t("Касса жабылды"));
    } catch (err) { toast.error(t(err instanceof Error ? err.message : "Кассаны жабу мүмкін болмады.")); }
    finally { setClosing(false); }
  };

  const viewed = rows.find((r) => r.o.order_id === view);

  return (
    <div>
      {/* Open register info */}
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-3xl border border-border bg-banner p-4 shadow-soft sm:px-5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-card"><Store className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{cash.sellerName}</p>
          <p className="text-xs text-muted-foreground">{t("Касса ашық · ")}{cash.date}</p>
        </div>
        <Pill tone="accent">{t("Касса ашық")}</Pill>
      </div>

      {/* Sale registration form */}
      <section className="mb-8 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{editId ? `#${editId}${t(" сатуын өңдеу")}` : t("Сатуды тіркеу")}</h2>
          {editId && (
            <Button variant="ghost" size="sm" onClick={() => { setEditId(null); setForm(empty()); }}><X className="h-4 w-4" />{t(" Өңдеуді тоқтату")}</Button>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <F label={t("Сатылған тауар")}>
            <Select value={form.product_id} onValueChange={(v) => set("product_id", v)}>
              <SelectTrigger aria-label={t("Сатылған тауар")}>
                <SelectValue placeholder={t("Тауарды таңдаңыз…")} />
              </SelectTrigger>
              <SelectContent>
                {db.products.map((p) => (
                  <SelectItem key={p.product_id} value={String(p.product_id)} disabled={p.stock_qty === 0}>
                    {p.name}{t(" — қоймада ")}{p.stock_qty}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {product && (
              <span className={`text-xs ${isLowStock(product) ? "text-warning-foreground" : "text-muted-foreground"}`}>
                {product.stock_qty}{t(" дана бар")}{isLowStock(product) ? t(" · қоры аз") : ""}
              </span>
            )}
          </F>
          <F label={t("Сатылған саны")}>
            <Input type="number" min={1} step={1} className="h-10 rounded-full bg-card px-4" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} />
          </F>
          <F label={t("Сату бағасы (бір данасы, ₸)")}>
            <Input type="number" min={0} step={1} className="h-10 rounded-full bg-card px-4" value={form.unit_price} onChange={(e) => set("unit_price", e.target.value)} />
          </F>
          <F label={t("Төлем әдісі")}>
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_METHODS.map((m) => (
                <Button key={m} type="button" variant="ghost" onClick={() => set("payment_method", m)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${form.payment_method === m ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}>
                  {payLabel(m)}
                </Button>
              ))}
            </div>
          </F>
          <div className="flex flex-col justify-end gap-2">
            <div className="flex items-baseline justify-between rounded-2xl bg-banner px-4 py-2">
              <span className="text-xs font-medium">{t("Барлығы")}</span>
              <span className="text-lg font-extrabold">{money(total)}</span>
            </div>
          </div>
        </div>
        <Button variant="lime" size="lg" className="mt-5 w-full sm:w-auto" disabled={saving} onClick={submit}>
          <CheckCircle2 className="h-4 w-4" /> {editId ? t("Өзгерістерді сақтау") : t("Сақтау")}
        </Button>
      </section>

      {/* Sales history */}
      <h2 className="mb-3 text-lg font-bold">{t("Сату тарихы")}</h2>
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Тауар, сатушы бойынша іздеу…")} className="h-10 rounded-full bg-card pl-10" />
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                {[t("Сату ID"), t("Күні"), t("Тауар"), t("Саны"), t("Сатушы"), t("Бірлік бағасы"), t("Барлығы"), t("Төлем"), t("Мәртебе"), ""].map((h) => (
                  <th key={h} className="whitespace-nowrap px-4 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.i.order_item_id} className="border-b border-border/60 last:border-0 hover:bg-muted/50">
                  <td className="px-4 py-3 text-muted-foreground">#{r.o.order_id}</td>
                  <td className="whitespace-nowrap px-4 py-3">{r.o.order_date}</td>
                  <td className="px-4 py-3 font-semibold">{r.product}</td>
                  <td className="px-4 py-3">{r.i.quantity}</td>
                  <td className="px-4 py-3">{r.seller}</td>
                  <td className="whitespace-nowrap px-4 py-3">{money(r.i.unit_price)}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-bold">{money(r.i.quantity * r.i.unit_price)}</td>
                  <td className="px-4 py-3"><Pill>{payLabel(r.o.payment_method)}</Pill></td>
                  <td className="px-4 py-3"><Pill tone={statusTone[r.o.status]}>{t(STATUS_LABEL[r.o.status])}</Pill></td>
                  <td className="px-4 py-3"><Actions status={r.o.status} onView={() => setView(r.o.order_id)} onEdit={() => startEdit(r.o.order_id)} onStatus={(s) => changeStatus(r.o.order_id, s)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="divide-y divide-border lg:hidden">
          {visible.map((r) => (
            <div key={r.i.order_item_id} className="space-y-1.5 p-4 text-sm">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <p className="truncate font-semibold">#{r.o.order_id} · {r.product} × {r.i.quantity}</p>
                <Pill tone={statusTone[r.o.status]}>{t(STATUS_LABEL[r.o.status])}</Pill>
              </div>
              <p className="truncate text-muted-foreground">{r.o.order_date} · {r.seller}</p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span><b>{money(r.i.quantity * r.i.unit_price)}</b> <span className="text-muted-foreground">· {payLabel(r.o.payment_method)}</span></span>
                <Actions status={r.o.status} onView={() => setView(r.o.order_id)} onEdit={() => startEdit(r.o.order_id)} onStatus={(s) => changeStatus(r.o.order_id, s)} />
              </div>
            </div>
          ))}
        </div>
        {visible.length === 0 && <p className="p-10 text-center text-sm text-muted-foreground">{t("Бұл күнге сатулар табылмады.")}</p>}
      </div>

      {/* Daily summary + close register */}
      <section className="mt-8 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{t("Бүгінгі жалпы сатылым")}</p>
            <p className="mt-1 truncate text-3xl font-extrabold tracking-tight" data-testid="daily-total">{money(summary.total)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {PAYMENT_METHODS.map((m) => (
                <span key={m} className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold" data-testid={`daily-${m}`}>
                  {payLabel(m)}: {money(summary.byMethod.get(m) ?? 0)}
                </span>
              ))}
            </div>
          </div>
          <Button variant="lime" size="lg" disabled={closing} className="h-auto min-h-11 w-full shrink-0 whitespace-normal rounded-full lg:w-auto" onClick={() => setConfirmClose(true)}>
            <LockKeyhole className="h-4 w-4" />{t(" Сатылымдарды сақтап, кассаны жабу ")}</Button>
        </div>
      </section>

      {/* Sale details dialog */}
      <Dialog open={view !== null} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle>{t("Сату #")}{view}</DialogTitle></DialogHeader>
          {viewed && (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {[
                [t("Күні"), viewed.o.order_date], [t("Мәртебе"), STATUS_LABEL[viewed.o.status]], [t("Тауар"), viewed.product], [t("Саны"), viewed.i.quantity],
                [t("Сатушы"), viewed.seller], [t("Бірлік бағасы"), money(viewed.i.unit_price)],
                [t("Төлем"), payLabel(viewed.o.payment_method)], [t("Жалпы сома"), money(viewed.o.total_amount)],
              ].map(([k, v]) => (
                <div key={String(k)}><dt className="text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></div>
              ))}
            </dl>
          )}
        </DialogContent>
      </Dialog>

      {/* Close register confirmation */}
      <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Кассаны жабу керек пе?")}</AlertDialogTitle>
            <AlertDialogDescription>{t(" Бүгінгі жалпы сатылым: ")}<b>{money(summary.total)}</b> ({PAYMENT_METHODS.map((m) => `${payLabel(m)}: ${money(summary.byMethod.get(m) ?? 0)}`).join(" · ")}{t("). Барлық сатулар сақталып, сату тарихында қалады. ")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">{t("Бас тарту")}</AlertDialogCancel>
            <AlertDialogAction className="rounded-full" onClick={closeCash}>{t("Иә, кассаны жабу")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  useLanguage();
  return <div className="grid content-start gap-1.5"><Label>{label}</Label>{children}</div>;
}

function Actions({ status, onView, onEdit, onStatus }: { status: string; onView: () => void; onEdit: () => void; onStatus: (s: "Cancelled" | "Refunded") => void }) {
  useLanguage();
  const paid = status === "Paid";
  return (
    <div className="flex justify-end gap-0.5">
      <Button size="icon" variant="ghost" className="rounded-full" aria-label={t("Қарау")} onClick={onView}><Eye className="h-4 w-4" /></Button>
      {paid && (
        <>
          <Button size="icon" variant="ghost" className="rounded-full" aria-label={t("Өңдеу")} onClick={onEdit}><Pencil className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" className="rounded-full" aria-label={t("Қайтару")} title={t("Қайтару")} onClick={() => onStatus("Refunded")}><Undo2 className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" className="rounded-full text-destructive hover:text-destructive" aria-label={t("Сатуды болдырмау")} title={t("Болдырмау")} onClick={() => onStatus("Cancelled")}><Ban className="h-4 w-4" /></Button>
        </>
      )}
    </div>
  );
}
