import { t, useLanguage, getLanguage } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { Area, Bar, LabelList, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { dailySeries, money, orderTotal, type DB } from "@/lib/crm-logic";

type View = "daily" | "weekly" | "monthly";

export function SalesChart({ db, month, employeeId, title = t("Сату түсімі"), chartType = "line" }: { db: DB; month: string; employeeId?: number; title?: string; chartType?: "line" | "bar" }) {
  const language = useLanguage();
  const [view, setView] = useState<View>("daily");
  const data = useMemo(() => {
    if (view === "daily") return dailySeries(db, month, employeeId).map((d) => ({ label: String(d.day), tip: d.date, amount: d.amount }));
    if (view === "weekly") {
      const days = dailySeries(db, month, employeeId);
      const weeks: { label: string; tip: string; amount: number }[] = [];
      for (let i = 0; i < days.length; i += 7) {
        const chunk = days.slice(i, i + 7);
        weeks.push({ label: `${weeks.length + 1}${t("-апта")}`, tip: `${chunk[0]?.date ?? ""} – ${chunk[chunk.length - 1]?.date ?? ""}`, amount: chunk.reduce((s, d) => s + d.amount, 0) });
      }
      return weeks;
    }
    const y = Number(month.slice(0, 4));
    return Array.from({ length: 12 }, (_, i) => {
      const m = `${y}-${String(i + 1).padStart(2, "0")}`;
      const amount = db.orders
        .filter((o) => o.status === "Paid" && o.order_date.startsWith(m) && (employeeId === undefined || o.employee_id === employeeId))
        .reduce((s, o) => s + orderTotal(db, o.order_id), 0);
      return { label: new Date(y, i, 1).toLocaleString(getLanguage(), { month: "short" }), tip: m, amount };
    });
  }, [db, month, employeeId, view, language]);

  const withDelta = data.map((d, i) => ({ ...d, delta: i === 0 ? 0 : d.amount - (data[i - 1]?.amount ?? 0) }));

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        <div className="flex rounded-full border border-border bg-muted p-1 text-sm">
          {(["daily", "weekly", "monthly"] as View[]).map((v) => (
            <Button variant="ghost" size="sm" aria-pressed={view === v} key={v} onClick={() => setView(v)} className={`rounded-full px-3 py-1 font-medium capitalize ${view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {{ daily: t("Күндік"), weekly: t("Апталық"), monthly: t("Айлық") }[v]}
            </Button>
          ))}
        </div>
      </div>
      <div className="h-72 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart accessibilityLayer data={withDelta} margin={{ left: 8, right: 8, top: 28 }}>
            <defs>
              <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.25} />
                <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} stroke="var(--color-muted-foreground)" interval="preserveStartEnd" />
            <YAxis tickLine={false} axisLine={false} fontSize={12} width={56} stroke="var(--color-muted-foreground)" tickFormatter={(v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}${t(" млн")}` : v >= 1e3 ? `${Math.round(v / 1e3)}${t(" мың")}` : v)} />
            <Tooltip
              cursor={{ stroke: "var(--color-border)" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0]?.payload as (typeof withDelta)[number] | undefined;
                if (!p) return null;
                return (
                  <div className="rounded-xl border border-border bg-card px-3 py-2 text-sm shadow-soft">
                    <p className="text-muted-foreground">{p.tip}</p>
                    <p className="font-bold">{money(p.amount)}</p>
                    {p.delta !== 0 && <p className={p.delta > 0 ? "text-success" : "text-destructive"}>{p.delta > 0 ? "▲" : "▼"} {money(Math.abs(p.delta))}</p>}
                  </div>
                );
              }}
            />
            {chartType === "bar" ? <Bar dataKey="amount" name={t("Түсім")} fill="var(--color-chart-2)" radius={[4, 4, 0, 0]} maxBarSize={44}>
              <LabelList dataKey="amount" position="top" fill="var(--color-muted-foreground)" fontSize={10} formatter={(value: unknown) => typeof value === "number" && value > 0 ? (value >= 1e6 ? `${(value / 1e6).toFixed(1)}${t(" млн")}` : value >= 1e3 ? `${Math.round(value / 1e3)}${t(" мың")}` : String(value)) : ""} />
            </Bar> : <>
            <Area type="monotone" dataKey="amount" stroke="none" fill="url(#salesFill)" />
            <Line
              type="monotone" dataKey="amount" stroke="var(--color-primary)" strokeWidth={2.5}
              dot={(props: { cx?: number; cy?: number; index?: number; payload?: { delta: number } }) => (
                <circle key={props.index} cx={props.cx} cy={props.cy} r={3.5} strokeWidth={2} stroke="var(--color-card)"
                  fill={!props.payload || props.payload.delta === 0 ? "var(--color-primary)" : props.payload.delta > 0 ? "var(--color-success)" : "var(--color-destructive)"} />
              )}
              activeDot={{ r: 6 }}
            />
            </>}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
