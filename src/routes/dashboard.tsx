import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Boxes, Coins, ShoppingCart, TrendingUp, Users } from "lucide-react";
import { useDB } from "@/lib/crm-store";
import { monthStats, finance, inventoryValue, todaySales, localDate, isLowStock, money, orderTotal, STATUS_LABEL } from "@/lib/crm-logic";
import { Pill, statusTone } from "@/components/crm/EntityPage";
import { PageHeader } from "@/components/crm/AppShell";
import { SalesChart } from "@/components/crm/SalesChart";
import { Award, CalendarDays, Package } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Шолу — Ordo CRM | ERP" },
      { name: "description", content: "Сатулар, қызметкерлер, тауарлар және қойма құнына шолу." },
      { property: "og:title", content: "Шолу — Ordo CRM | ERP" },
      { property: "og:description", content: "Сатулар, қызметкерлер, тауарлар және қойма құнына шолу." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const db = useDB();
  const fin = finance(db);
  const month = localDate().slice(0, 7);
  const ms = monthStats(db, month);
  const bestEmp = ms.bestSeller && db.employees.find((e) => e.employee_id === ms.bestSeller?.employee_id);
  const topP = ms.products[0];
  const topProd = topP && db.products.find((p) => p.product_id === topP.product_id);
  const stats = [
    { label: "Барлық қызметкерлер", value: db.employees.length, icon: Users, bg: "pastel-2", to: "/employees" },
    { label: "Барлық тауарлар", value: db.products.length, icon: Boxes, bg: "pastel-3", to: "/products" },
    { label: "Қойма құны", value: money(inventoryValue(db)), icon: Coins, bg: "pastel-5", to: "/products" },
  ] as const;
  const salesToday = todaySales(db);
  const recent = salesToday.transactions;
  const low = db.products.filter(isLowStock);
  const ename = (id: number) => db.employees.find((e) => e.employee_id === id)?.full_name ?? `#${id}`;

  return (
    <div>
      <PageHeader
        title="Шолу"
        action={
          <Button asChild variant="lime" size="lg" className="rounded-full">
            <Link to="/sales">+ Жаңа сату</Link>
          </Button>
        }
      />
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground"><span className="pastel-2 grid h-9 w-9 place-items-center rounded-xl"><CalendarDays className="h-4 w-4 text-foreground" /></span>Айлық түсім</div>
          <p className="truncate text-3xl font-extrabold tracking-tight">{money(ms.revenue)}</p>
          <p className="text-xs text-muted-foreground">осы айда {ms.count} төленген сату</p>
        </div>
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground"><span className="pastel-3 grid h-9 w-9 place-items-center rounded-xl"><Award className="h-4 w-4 text-foreground" /></span>Айдың үздік сатушысы</div>
          <p className="truncate text-xl font-extrabold">{bestEmp?.full_name ?? "Әзірге сату жоқ"}</p>
          <p className="text-sm font-semibold text-primary">{ms.bestSeller ? money(ms.bestSeller.amount) : "—"}</p>
        </div>
        <div className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft">
          {topProd?.image_url ? <img src={topProd.image_url} alt={topProd.name} className="h-20 w-20 shrink-0 rounded-2xl object-cover" /> : <span className="pastel-4 grid h-20 w-20 shrink-0 place-items-center rounded-2xl"><Package className="h-6 w-6" /></span>}
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Ең көп сатылған тауар</p>
            <p className="truncate text-lg font-extrabold">{topProd?.name ?? "Әзірге сату жоқ"}</p>
            <p className="text-sm font-semibold text-primary">{topP ? `осы айда ${topP.qty} дана сатылды` : "—"}</p>
          </div>
        </div>
      </div>

      <div className="mb-8"><SalesChart db={db} month={month} title="Күндік сатулар — осы ай" chartType="bar" /></div>

      <section className="mb-8 rounded-3xl border border-border bg-banner p-5 shadow-soft">
        <div className="mb-4 flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground"><TrendingUp className="h-4 w-4" /></span>
          <h2 className="min-w-0 flex-1 truncate font-bold">Жалпы бюджет және түсім</h2>
          <Link to="/sales" className="flex shrink-0 items-center gap-1 text-sm font-medium">Сатулар <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            ["Жалпы түсім", money(fin.totalRevenue)],
            ["Бүгінгі сатулар", `${money(fin.todayRevenue)} · ${fin.todayCount}`],
            ["Айлық түсім", money(fin.monthRevenue)],
            ["Сатулар саны", fin.salesCount],
          ].map(([k, v]) => (
            <div key={String(k)} className="rounded-2xl bg-card/80 p-4">
              <p className="text-xs text-muted-foreground">{k}</p>
              <p className="truncate text-lg font-extrabold tracking-tight sm:text-xl">{v}</p>
            </div>
          ))}
          <div className="col-span-2 rounded-2xl bg-card/80 p-4 lg:col-span-1">
            <p className="mb-1 text-xs text-muted-foreground">Ең көп сатылған тауарлар</p>
            <ol className="space-y-0.5 text-sm">
              {fin.best.slice(0, 3).map((b, i) => (
                <li key={b.product_id} className="flex justify-between gap-2"><span className="truncate">{i + 1}. {b.name}</span><b className="shrink-0">{b.qty}</b></li>
              ))}
              {fin.best.length === 0 && <li className="text-muted-foreground">Әзірге төленген сату жоқ</li>}
            </ol>
          </div>
        </div>
      </section>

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
            <h2 className="text-lg font-bold">Бүгінгі жасалған сатылымдар</h2>
            <Link to="/sales" className="text-sm font-medium text-muted-foreground hover:text-foreground">Барлығын көру →</Link>
          </div>
          <div className="divide-y divide-border">
            {recent.map((o) => (
              <div key={o.order_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-semibold">#{o.order_id} · {db.order_items.filter((i) => i.order_id === o.order_id).map((i) => `${db.products.find((p) => p.product_id === i.product_id)?.name ?? "Тауар"} × ${i.quantity}`).join(", ")}</p>
                  <p className="truncate text-muted-foreground">{o.order_date} · {ename(o.employee_id)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Pill tone={statusTone[o.status]}>{STATUS_LABEL[o.status]}</Pill>
                  <b className="shrink-0">{money(orderTotal(db, o.order_id))}</b>
                </div>
              </div>
            ))}
            {recent.length === 0 && <p className="py-6 text-sm text-muted-foreground">Бүгін сатылым тіркелмеген.</p>}
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-border pt-4 font-bold"><span>Бүгінгі сатылымдардың жалпы сомасы</span><span>{money(salesToday.total)}</span></div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h2 className="mb-3 text-lg font-bold">Белсенділік және ескертулер</h2>
          <ul className="space-y-3 text-sm">
            {low.map((p) => (
              <li key={p.product_id} className="flex items-start gap-3 rounded-2xl bg-warning p-3 text-warning-foreground">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span><b>{p.name}</b> қоры аз ({p.stock_qty} қалды)</span>
              </li>
            ))}
            {recent.slice(0, 4).map((o) => (
              <li key={o.order_id} className="flex items-start gap-3 rounded-2xl bg-muted p-3">
                <ShoppingCart className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span><b>#{o.order_id}</b> сатылымы: <b>{STATUS_LABEL[o.status]}</b></span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
