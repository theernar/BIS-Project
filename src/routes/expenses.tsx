import { t, useLanguage } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/crm/AppShell";
import { AdminOnly, monthLabel } from "@/components/crm/AdminOnly";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { useDB } from "@/lib/crm-store";
import { money, storeToday } from "@/lib/crm-logic";
import { EXPENSE_CATEGORIES, expensesTotal, isDemoExpense, monthExpenses, type Expense } from "@/lib/expense-logic";
import { deleteExpense, saveExpense } from "@/lib/expense-actions";

export const Route = createFileRoute("/expenses")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: t("Ай шығындары — Aza Market") },
      { name: "description", content: t("Кассадан төленген айлық шығындарды тіркеу және бақылау.") },
      { property: "og:title", content: t("Ай шығындары — Aza Market") },
      { property: "og:description", content: t("Кассадан төленген айлық шығындарды тіркеу және бақылау.") },
    ],
  }),
  component: () => <AdminOnly><ExpensesPage /></AdminOnly>,
});

type Form = { id?: number; title: string; description: string; category: string; amount: string; expense_date: string };

function ExpensesPage() {
  useLanguage();
  const db = useDB();
  const month = storeToday().slice(0, 7);
  const rows = monthExpenses(db, month);
  const total = expensesTotal(rows);
  const [form, setForm] = useState<Form | null>(null);
  const [err, setErr] = useState("");

  const open = (e?: Expense) => {
    setErr("");
    setForm(e ? { id: e.expense_id, title: e.title, description: e.description, category: e.category, amount: String(e.amount), expense_date: e.expense_date } : { title: "", description: "", category: "", amount: "", expense_date: storeToday() });
  };
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form) return;
    const r = saveExpense({ title: form.title, description: form.description, category: form.category, amount: Number(form.amount), expense_date: form.expense_date }, form.id);
    if (r) return setErr(r);
    toast.success(form.id ? t("Шығын жаңартылды") : t("Шығын қосылды"));
    setForm(null);
  };
  const remove = (e: Expense) => {
    if (!confirm(`«${e.title}${t("» шығынын өшіру керек пе?")}`)) return;
    const r = deleteExpense(e.expense_id);
    if (r) toast.error(r);
    else toast.success(t("Шығын өшірілді"));
  };

  return (
    <div>
      <PageHeader title={t("Ай шығындары")} action={<Button variant="lime" size="lg" className="rounded-full" onClick={() => open()}><Plus className="h-4 w-4" />{t(" Жаңа шығын")}</Button>} />
      <div className="mb-6 flex items-center gap-4 rounded-3xl border border-border bg-banner p-5 shadow-soft">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-card"><Wallet className="h-5 w-5" /></span>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground capitalize">{monthLabel(month)} · {rows.length}{t(" шығын")}</p>
          <p className="truncate text-3xl font-extrabold tracking-tight" data-testid="expense-total">{money(total)}</p>
        </div>
      </div>
      <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
        <div className="divide-y divide-border">
          {rows.length === 0 && <p className="py-6 text-sm text-muted-foreground">{t("Осы айда шығын тіркелмеген.")}</p>}
          {rows.map((e) => (
            <div key={e.expense_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-semibold">{e.title} <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{e.category}</span></p>
                <p className="truncate text-muted-foreground">{e.expense_date}{e.description ? ` · ${e.description}` : ""}</p>
              </div>
              <div className="flex items-center gap-2">
                <b className="shrink-0">{money(e.amount)}</b>
                {!isDemoExpense(e) && (
                  <>
                    <Button variant="ghost" size="icon" aria-label={t("Өңдеу")} onClick={() => open(e)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" aria-label={t("Өшіру")} onClick={() => remove(e)}><Trash2 className="h-4 w-4" /></Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between border-t border-border pt-4 font-bold"><span>{t("Айлық шығындардың жалпы сомасы")}</span><span>{money(total)}</span></div>
      </section>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{form?.id ? t("Шығынды өңдеу") : t("Жаңа шығын")}</DialogTitle></DialogHeader>
          {form && (
            <form onSubmit={submit} className="space-y-3">
              <div><Label htmlFor="ex-title">{t("Атауы")}</Label><Input id="ex-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div><Label htmlFor="ex-desc">{t("Сипаттамасы")}</Label><Textarea id="ex-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div><Label>{t("Санаты")}</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger aria-label={t("Санаты")}><SelectValue placeholder={t("Санатты таңдаңыз")} /></SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label htmlFor="ex-amount">{t("Сомасы (₸)")}</Label><Input id="ex-amount" type="number" min="0" step="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
                <div><Label>{t("Күні")}</Label><DatePicker value={form.expense_date} onChange={(v) => setForm({ ...form, expense_date: v })} aria-label={t("Шығын күні")} /></div>
              </div>
              {err && <p role="alert" className="text-sm font-medium text-destructive">{err}</p>}
              <Button type="submit" className="w-full rounded-full">{t("Сақтау")}</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
