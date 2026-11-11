import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/crm/AppShell";
import { AdminOnly, Avatar, monthLabel } from "@/components/crm/AdminOnly";
import { useDB } from "@/lib/crm-store";
import { dailySeries, money } from "@/lib/crm-logic";
import { bestSellerReport, monthReport, previousMonth } from "@/lib/expense-logic";

export const Route = createFileRoute("/reports/previous-month")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Өткен ай жайлы мәліметтер — Aza Market" },
      { name: "description", content: "Өткен айдың айналымы, таза пайдасы, күндік сатулары және шығындары." },
      { property: "og:title", content: "Өткен ай жайлы мәліметтер — Aza Market" },
      { property: "og:description", content: "Өткен айдың айналымы, таза пайдасы, күндік сатулары және шығындары." },
    ],
  }),
  component: () => <AdminOnly><Report /></AdminOnly>,
});

const card = "rounded-3xl border border-border bg-card p-5 shadow-soft";

function Report() {
  const db = useDB();
  const month = previousMonth();
  const best = bestSellerReport(db, month);
  const rep = monthReport(db, month);
  const daily = dailySeries(db, month);
  return (
    <div>
      <Link to="/dashboard" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Шолу</Link>
      <PageHeader title="Өткен ай жайлы мәліметтер" />
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <section className={card}>
          <p className="mb-3 text-sm text-muted-foreground">Өткен айдың үздік сатушысы</p>
          <div className="flex items-center gap-3">
            <Avatar name={best?.employee?.full_name} size="h-12 w-12 text-xl" />
            <p className="truncate text-lg font-extrabold">{best ? best.employee?.full_name ?? `#${best.employee_id}` : "Сату жоқ"}</p>
          </div>
        </section>
        <section className={card}>
          <p className="text-sm text-muted-foreground">Айлық айналым · {monthLabel(month)}</p>
          <p className="mt-2 truncate text-3xl font-extrabold tracking-tight">{money(rep.turnover)}</p>
        </section>
        <section className="rounded-3xl border border-border bg-banner p-5 shadow-soft">
          <p className="text-sm text-muted-foreground">Айлық таза пайда</p>
          <p className="mt-2 truncate text-3xl font-extrabold tracking-tight" data-testid="net-profit">{money(rep.netProfit)}</p>
          <p className="text-xs text-muted-foreground">{money(rep.turnover)} − {money(rep.totalExpenses)}</p>
        </section>
      </div>
      <section className={`${card} mb-6`}>
        <h2 className="mb-4 text-lg font-bold">Күндік касса айналымы</h2>
        <div className="h-72 sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={daily} margin={{ left: 8, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} stroke="var(--color-muted-foreground)" interval={0} />
              <YAxis tickLine={false} axisLine={false} fontSize={12} width={56} stroke="var(--color-muted-foreground)" tickFormatter={(v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)} млн` : v >= 1e3 ? `${Math.round(v / 1e3)} мың` : v)} />
              <Tooltip cursor={{ fill: "var(--color-muted)" }} content={({ active, payload }) => active && payload?.[0] ? (
                <div className="rounded-xl border border-border bg-card px-3 py-2 text-sm shadow-soft"><p className="text-muted-foreground">{payload[0].payload.date}</p><b>{money(Number(payload[0].value))}</b></div>
              ) : null} />
              <Bar dataKey="amount" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className={card}>
        <h2 className="mb-3 text-lg font-bold">Айлық шығындар</h2>
        <div className="divide-y divide-border">
          {rep.expenses.length === 0 && <p className="py-4 text-sm text-muted-foreground">Бұл айда шығын тіркелмеген.</p>}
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
        <div className="mt-4 flex justify-between border-t border-border pt-4 font-bold"><span>Шығындардың жалпы сомасы</span><span>{money(rep.totalExpenses)}</span></div>
      </section>
    </div>
  );
}
