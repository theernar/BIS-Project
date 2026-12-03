import { t, useLanguage } from "@/lib/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Boxes, Coins, ShoppingCart, TrendingUp, Users } from "lucide-react";
import { useDB } from "@/lib/crm-store";
import { bestSellerReport, previousMonth } from "@/lib/expense-logic";
import { monthStats, inventoryValue, todaySales, storeToday, isLowStock, money, orderTotal, STATUS_LABEL } from "@/lib/crm-logic";
import { Pill, statusTone } from "@/components/crm/EntityPage";
import { PageHeader } from "@/components/crm/AppShell";
import { SalesChart } from "@/components/crm/SalesChart";
import { Award, CalendarDays, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsAdmin } from "@/lib/session";
import { almatyParts, monthOpenings } from "@/lib/opening-logic";
import { ChevronDown, Clock } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: t("Шолу — Aza Market") },
      { name: "description", content: t("Сатулар, қызметкерлер, тауарлар және қойма құнына шолу.") },
      { property: "og:title", content: t("Шолу — Aza Market") },
      { property: "og:description", content: t("Сатулар, қызметкерлер, тауарлар және қойма құнына шолу.") },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  useLanguage();
  const db = useDB();
  const admin = useIsAdmin();
  const openings = monthOpenings(db, almatyParts(new Date()).date.slice(0, 7));
  const [openingsOpen, setOpeningsOpen] = useState(false);
  const lastOpening = openings[0];
  const prev = bestSellerReport(db, previousMonth());
  const month = storeToday().slice(0, 7);
  const ms = monthStats(db, month);
  const topP = ms.products[0];
  const topProd = topP && db.products.find((p) => p.product_id === topP.product_id);
  const stats = [
    { label: t("Барлық қызметкерлер"), value: db.employees.length, icon: Users, bg: "pastel-2", to: "/employees" },
    { label: t("Барлық тауарлар"), value: db.products.length, icon: Boxes, bg: "pastel-3", to: "/products" },
    { label: t("Қойма құны"), value: money(inventoryValue(db)), icon: Coins, bg: "pastel-5", to: "/products" },
  ] as const;
  const salesToday = todaySales(db);
  const recent = salesToday.transactions;
  const low = db.products.filter(isLowStock);
  const ename = (id: number) => db.employees.find((e) => e.employee_id === id)?.full_name ?? `#${id}`;

  return (
    <div>
      <PageHeader
        title={t("Шолу")}
        action={
          <Button asChild variant="lime" size="lg" className="rounded-full">
            <Link to="/sales">{t("+ Жаңа сату")}</Link>
          </Button>
        }
      />
      <div className={`mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 ${admin ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}>
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground"><span className="pastel-2 grid h-9 w-9 place-items-center rounded-xl"><CalendarDays className="h-4 w-4 text-foreground" /></span>{t("Айлық түсім")}</div>
          <p className="truncate text-3xl font-extrabold tracking-tight">{money(ms.revenue)}</p>
          <p className="text-xs text-muted-foreground">{t("осы айда ")}{ms.count}{t(" төленген сату")}</p>
        </div>
        <Link to="/reports/best-seller" className="rounded-3xl border border-border bg-card p-5 shadow-soft transition-transform hover:-translate-y-0.5">
          <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground"><span className="pastel-3 grid h-9 w-9 place-items-center rounded-xl"><Award className="h-4 w-4 text-foreground" /></span>{t("Өткен айдың үздік сатушысы")}<ArrowRight className="ml-auto h-4 w-4" /></div>
          <p className="truncate text-xl font-extrabold">{prev?.employee?.full_name ?? t("Өткен айда сату жоқ")}</p>
          <p className="text-sm font-semibold text-primary">{prev ? money(prev.revenue) : "—"}</p>
        </Link>
        {admin && <Link to="/reports/previous-month" className="rounded-3xl border border-border bg-banner p-5 shadow-soft transition-transform hover:-translate-y-0.5">
          <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground"><span className="grid h-9 w-9 place-items-center rounded-xl bg-card"><TrendingUp className="h-4 w-4 text-foreground" /></span>{t("Есеп")}<ArrowRight className="ml-auto h-4 w-4" /></div>
          <p className="text-xl font-extrabold">{t("Өткен ай жайлы мәліметтер")}</p>
          <p className="text-sm text-muted-foreground">{t("Айналым, таза пайда, шығындар")}</p>
        </Link>}
        <div className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft">
          {topProd?.image_url ? <img src={topProd.image_url} alt={topProd.name} className="h-20 w-20 shrink-0 rounded-2xl object-cover" /> : <span className="pastel-4 grid h-20 w-20 shrink-0 place-items-center rounded-2xl"><Package className="h-6 w-6" /></span>}
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{t("Ең көп сатылған тауар")}</p>
            <p className="truncate text-lg font-extrabold">{topProd?.name ?? t("Әзірге сату жоқ")}</p>
            <p className="text-sm font-semibold text-primary">{topP ? `${t("осы айда ")}${topP.qty}${t(" дана сатылды")}` : "—"}</p>
          </div>
        </div>
      </div>

      <div className="mb-8"><SalesChart db={db} month={month} title={t("Күндік сатулар — осы ай")} chartType="bar" /></div>


      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="group rounded-3xl border border-border bg-card p-3 shadow-soft transition-transform hover:-translate-y-0.5">
            <div className={`${s.bg} grid h-24 place-items-center rounded-2xl`}>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-card shadow-soft"><s.icon className="h-5 w-5" /></span>
            </div>
            <div className="px-2 pb-1 pt-3">
              <p className="text-2xl font-extrabold tracking-tight">{s.value}</p>
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <section className="rounded-3xl border border-border bg-card p-5 shadow-soft lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">{t("Бүгінгі жасалған сатылымдар")}</h2>
            <Link to="/sales" className="text-sm font-medium text-muted-foreground hover:text-foreground">{t("Барлығын көру →")}</Link>
          </div>
          <div className="divide-y divide-border">
            {recent.map((o) => (
              <div key={o.order_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-semibold">#{o.order_id} · {db.order_items.filter((i) => i.order_id === o.order_id).map((i) => `${db.products.find((p) => p.product_id === i.product_id)?.name ?? "Тауар"} × ${i.quantity}`).join(", ")}</p>
                  <p className="truncate text-muted-foreground">{o.order_date} · {ename(o.employee_id)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Pill tone={statusTone[o.status]}>{t(STATUS_LABEL[o.status])}</Pill>
                  <b className="shrink-0">{money(orderTotal(db, o.order_id))}</b>
                </div>
              </div>
            ))}
            {recent.length === 0 && <p className="py-6 text-sm text-muted-foreground">{t("Бүгін сатылым тіркелмеген.")}</p>}
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-border pt-4 font-bold"><span>{t("Бүгінгі сатылымдардың жалпы сомасы")}</span><span>{money(salesToday.total)}</span></div>
        </section>

        <section className="min-w-0 self-start rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5 lg:col-span-2" data-testid="store-openings">
          <button
            type="button"
            onClick={() => setOpeningsOpen((v) => !v)}
            aria-expanded={openingsOpen}
            aria-controls="store-openings-body"
            className="flex w-full touch-manipulation items-start gap-3 rounded-2xl text-left sm:items-center"
          >
            <Clock className="mt-0.5 h-5 w-5 shrink-0 sm:mt-0" />
            <span className="min-w-0 flex-1">
              <h2 className="text-base font-bold leading-snug sm:text-lg">{t(" Осы айда дүкен қай уақыттарда ашылды?")}</h2>
              {!openingsOpen && (
                <span className="mt-0.5 block text-xs font-medium text-muted-foreground sm:text-sm">
                  {openings.length === 0 ? t("Осы айда касса ашылмаған.") : <>{openings.length}{t(" ашылу жазбасы")}{lastOpening ? ` · ${t("Соңғы ашылу: ")}${lastOpening.date} ${lastOpening.time.slice(0, 5)}` : ""}</>}
                </span>
              )}
            </span>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted">
              <ChevronDown className={`h-4 w-4 transition-transform ${openingsOpen ? "rotate-180" : ""}`} />
            </span>
          </button>
          <div id="store-openings-body" hidden={!openingsOpen} className="mt-3">
            {openings.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">{t("Осы айда касса ашылмаған.")}</p>
            ) : (
              <>
                <ul className="divide-y divide-border/60 sm:hidden">
                  {openings.map((o) => (
                    <li key={o.opening_id} className="py-3">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold">{o.date}</span>
                        <span className="font-bold tabular-nums">{o.time.slice(0, 5)} – {o.close_time ? o.close_time.slice(0, 5) : "—"}</span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">{o.full_name}</p>
                    </li>
                  ))}
                </ul>
                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-3 py-2 font-semibold">{t("Күні")}</th><th className="px-3 py-2 font-semibold">{t("Ашылу уақыты")}</th><th className="px-3 py-2 font-semibold">{t("Жабылу уақыты")}</th><th className="px-3 py-2 font-semibold">{t("Кассирдің аты-жөні")}</th>
                    </tr></thead>
                    <tbody>
                      {openings.map((o) => (
                        <tr key={o.opening_id} className="border-b border-border/60 last:border-0">
                          <td className="whitespace-nowrap px-3 py-2.5">{o.date}</td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-bold">{o.time.slice(0, 5)}</td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-bold">{o.close_time ? o.close_time.slice(0, 5) : "—"}</td>
                          <td className="px-3 py-2.5">{o.full_name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h2 className="mb-3 text-lg font-bold">{t("Белсенділік және ескертулер")}</h2>
          <ul className="space-y-3 text-sm">
            {low.map((p) => (
              <li key={p.product_id} className="flex items-start gap-3 rounded-2xl bg-warning p-3 text-warning-foreground">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span><b>{p.name}</b>{t(" қоры аз (")}{p.stock_qty}{t(" қалды)")}</span>
              </li>
            ))}
            {recent.slice(0, 4).map((o) => (
              <li key={o.order_id} className="flex items-start gap-3 rounded-2xl bg-muted p-3">
                <ShoppingCart className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span><b>#{o.order_id}</b>{t(" сатылымы: ")}<b>{t(STATUS_LABEL[o.status])}</b></span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
