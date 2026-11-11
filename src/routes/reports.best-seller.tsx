import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/crm/AppShell";
import { AdminOnly, Avatar, monthLabel } from "@/components/crm/AdminOnly";
import { useDB } from "@/lib/crm-store";
import { money } from "@/lib/crm-logic";
import { BONUS_THRESHOLD, DINNER_THRESHOLD, bestSellerReport, previousMonth } from "@/lib/expense-logic";

export const Route = createFileRoute("/reports/best-seller")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Өткен айдың үздік сатушысы — Aza Market" },
      { name: "description", content: "Өткен күнтізбелік айдағы ең көп түсім әкелген сатушы." },
      { property: "og:title", content: "Өткен айдың үздік сатушысы — Aza Market" },
      { property: "og:description", content: "Өткен күнтізбелік айдағы ең көп түсім әкелген сатушы." },
    ],
  }),
  component: () => <AdminOnly><BestSeller /></AdminOnly>,
});

function BestSeller() {
  const db = useDB();
  const month = previousMonth();
  const r = bestSellerReport(db, month);
  return (
    <div>
      <Link to="/dashboard" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Шолу</Link>
      <PageHeader title="Өткен айдың үздік сатушысы" />
      <p className="-mt-4 mb-6 text-sm capitalize text-muted-foreground">{monthLabel(month)}</p>
      {!r ? (
        <p className="rounded-3xl border border-border bg-card p-6 text-sm text-muted-foreground shadow-soft">Өткен айда төленген сату тіркелмеген.</p>
      ) : (
        <div className="rounded-3xl border border-border bg-card p-6 shadow-soft">
          <div className="mb-6 flex items-center gap-4">
            <Avatar name={r.employee?.full_name} />
            <div className="min-w-0">
              <p className="truncate text-2xl font-extrabold">{r.employee?.full_name ?? `#${r.employee_id}`}</p>
              <p className="text-sm text-muted-foreground">{r.employee?.position ?? "Көрсетілмеген"} · Профиль суреті жүктелмеген</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Сатулар саны", `${r.count}`],
              ["Жалпы түсім", money(r.revenue)],
              ["Ең ірі сату күні", r.topSaleDate ? `${r.topSaleDate} · ${money(r.topSaleAmount)}` : "—"],
              ["Бонустар", `${r.bonusDays} бонус күні · ${r.dinnerDays} кешкі ас`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-muted p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="text-lg font-extrabold">{v}</p></div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Бонус күні — күндік сатылым {money(BONUS_THRESHOLD)}-ден асқан күн; кешкі ас — {money(DINNER_THRESHOLD)}-ден асқан күн. Бонустың ақшалай сомасы орнатылмаған.</p>
        </div>
      )}
    </div>
  );
}
