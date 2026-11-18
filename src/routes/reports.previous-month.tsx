import { t, useLanguage } from "@/lib/i18n";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ImagePlus, PackageX } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/crm/AppShell";
import { AdminOnly, Avatar, monthLabel } from "@/components/crm/AdminOnly";
import { openingStats } from "@/lib/opening-logic";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDB } from "@/lib/crm-store";
import { dailySeries, defectLoss, money, monthStats } from "@/lib/crm-logic";
import { availableMonths, bestSellerReport, monthDefects, monthReport, previousMonth } from "@/lib/expense-logic";

export const Route = createFileRoute("/reports/previous-month")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: t("Айлық мәліметтер — Aza Market") },
      { name: "description", content: t("Таңдалған айдың айналымы, таза пайдасы, күндік сатулары, үздік тауары мен ақаулы тауарлары.") },
      { property: "og:title", content: t("Айлық мәліметтер — Aza Market") },
      { property: "og:description", content: t("Таңдалған айдың айналымы, таза пайдасы, күндік сатулары, үздік тауары мен ақаулы тауарлары.") },
    ],
  }),
  component: Report,
});

const card = "rounded-3xl border border-border bg-card p-5 shadow-soft";

function Report() {
  useLanguage();
  return <AdminOnly><ReportBody /></AdminOnly>;
}

function ReportBody() {
  useLanguage();
  const db = useDB();
  const months = availableMonths(db);
  const [month, setMonth] = useState(previousMonth());
  const best = bestSellerReport(db, month);
  const rep = monthReport(db, month);
  const daily = dailySeries(db, month);
  const topP = monthStats(db, month).products[0];
  const topProd = topP && db.products.find((p) => p.product_id === topP.product_id);
  const defects = monthDefects(db, month);
  const op = openingStats(db, month);
  const totalLoss = defects.reduce((s, d) => s + defectLoss(d), 0);

  return (
    <div>
      <Link to="/dashboard" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />{t(" Шолу")}</Link>
      <PageHeader
        title={t("Ай жайлы мәліметтер")}
        action={
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger aria-label={t("Айды таңдау")} className="w-full sm:w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m} value={m} className="capitalize">{monthLabel(m)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <p className="-mt-4 mb-6 text-sm capitalize text-muted-foreground">{t("Есепті кезең: ")}<b className="text-foreground">{monthLabel(month)}</b></p>
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <section className={card}>
          <p className="mb-3 text-sm text-muted-foreground">{t("Айдың үздік сатушысы")}</p>
          <div className="flex items-center gap-3">
            <Avatar name={best?.employee?.full_name} size="h-12 w-12 text-xl" />
            <p className="truncate text-lg font-extrabold">{best ? best.employee?.full_name ?? `#${best.employee_id}` : t("Сату жоқ")}</p>
          </div>
        </section>
        <section className={card}>
          <p className="text-sm text-muted-foreground">{t("Айлық айналым · ")}{monthLabel(month)}</p>
          <p className="mt-2 truncate text-3xl font-extrabold tracking-tight">{money(rep.turnover)}</p>
        </section>
        <section className="rounded-3xl border border-border bg-banner p-5 shadow-soft">
          <p className="text-sm text-muted-foreground">{t("Айлық таза пайда")}</p>
          <p className="mt-2 truncate text-3xl font-extrabold tracking-tight" data-testid="net-profit">{money(rep.netProfit)}</p>
          <p className="text-xs text-muted-foreground">{money(rep.turnover)} − {money(rep.totalExpenses)}</p>
        </section>
      </div>
      <section className={`${card} mb-6`} data-testid="opening-stats">
        <h2 className="mb-4 text-lg font-bold">{t("Дүкеннің ашылу уақыты")}</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {([[t("Дүкеннің орташа ашылу уақыты"), op?.average, undefined], [t("Ең ерте ашылған уақыт"), op?.earliest.time, op?.earliest.name], [t("Ең кеш ашылу уақыты"), op?.latest.time, op?.latest.name], [t("Ең ерте жабылу уақыты"), op?.earliestClose?.time, op?.earliestClose?.name]] as const).map(([k, v, n]) => (
            <div key={k} className="rounded-2xl bg-muted p-4">
              <p className="text-sm text-muted-foreground">{k}</p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight">{v ?? "—"}</p>
              {n && <p className="mt-1 truncate text-sm font-semibold">{n}</p>}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{op ? `${op.days}${t(" ашылған күн бойынша есептелді (Алматы уақыты)")}` : t("Бұл айда касса ашылған күн тіркелмеген.")}</p>
      </section>
      <section className={`${card} mb-6`}>
        <h2 className="mb-4 text-lg font-bold">{t("Күндік касса айналымы")}</h2>
        <div className="h-72 sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ left: 8, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} stroke="var(--color-muted-foreground)" interval={0} />
              <YAxis tickLine={false} axisLine={false} fontSize={12} width={56} stroke="var(--color-muted-foreground)" tickFormatter={(v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}${t(" млн")}` : v >= 1e3 ? `${Math.round(v / 1e3)}${t(" мың")}` : v)} />
              <Tooltip cursor={{ fill: "var(--color-muted)" }} content={({ active, payload }) => active && payload?.[0] ? (
                <div className="rounded-xl border border-border bg-card px-3 py-2 text-sm shadow-soft"><p className="text-muted-foreground">{payload[0].payload.date}</p><b>{money(Number(payload[0].value))}</b></div>
              ) : null} />
              <Bar dataKey="amount" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={card}>
          <h2 className="mb-4 text-lg font-bold">{t("Ең көп сатылған тауар")}</h2>
          {topP ? (
            <div className="flex items-center gap-4">
              {topProd?.image_url ? (
                <img src={topProd.image_url} alt={topProd.name} className="h-24 w-24 shrink-0 rounded-2xl object-cover" />
              ) : (
                <span className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl bg-muted text-muted-foreground"><ImagePlus className="h-8 w-8" /></span>
              )}
              <div className="min-w-0">
                <p className="truncate text-lg font-extrabold">{topProd?.name ?? `${t("Тауар #")}${topP.product_id}`}</p>
                <p className="text-sm text-muted-foreground">{topProd?.category ?? "—"}</p>
                <p className="mt-1 text-sm font-semibold text-primary">{monthLabel(month)}{t(" айында ")}{topP.qty}{t(" дана сатылды")}</p>
              </div>
            </div>
          ) : (
            <p className="py-4 text-sm text-muted-foreground">{t("Бұл айда сату тіркелмеген.")}</p>
          )}
        </section>

        <section className={card}>
          <h2 className="mb-4 text-lg font-bold">{t("Ақау шыққан тауарлар")}</h2>
          {defects.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-6 text-center">
              <PackageX className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{t("Бұл айда ақаулы тауар тіркелмеген.")}</p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-border">
                {defects.map((d) => {
                  const p = db.products.find((x) => x.product_id === d.product_id);
                  return (
                    <div key={d.defect_id} className="flex items-center gap-3 py-3 text-sm">
                      {p?.image_url ? (
                        <img src={p.image_url} alt={p.name} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground"><ImagePlus className="h-5 w-5" /></span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{p?.name ?? `${t("Тауар #")}${d.product_id}`}</p>
                        <p className="truncate text-muted-foreground">{d.reported_date} · {d.quantity}{t(" дана")}</p>
                      </div>
                      <b className="shrink-0 text-destructive">−{money(defectLoss(d))}</b>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex justify-between border-t border-border pt-4 font-bold"><span>{t("Ақаулы тауарлардан жалпы шығын")}</span><span className="text-destructive">{money(totalLoss)}</span></div>
            </>
          )}
        </section>
      </div>

      <section className={card}>
        <h2 className="mb-3 text-lg font-bold">{t("Айлық шығындар")}</h2>
        <div className="divide-y divide-border">
          {rep.expenses.length === 0 && <p className="py-4 text-sm text-muted-foreground">{t("Бұл айда шығын тіркелмеген.")}</p>}
          {rep.expenses.map((e) => (
            <div key={e.expense_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-semibold">{e.title} <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{e.category}</span></p>
                <p className="truncate text-muted-foreground">{e.expense_date}{e.description ? ` · ${e.description}` : ""}</p>
              </div>
              <b>{money(e.amount)}</b>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between border-t border-border pt-4 font-bold"><span>{t("Шығындардың жалпы сомасы")}</span><span>{money(rep.totalExpenses)}</span></div>
      </section>
    </div>
  );
}
