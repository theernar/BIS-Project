import { t, useLanguage } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BadgeCheck, CalendarCheck, ChevronDown, ChevronRight, Coins, Gift, ShoppingBag, Wallet } from "lucide-react";
import { PageHeader } from "@/components/crm/AppShell";
import { SalesChart } from "@/components/crm/SalesChart";
import { Pill, statusTone } from "@/components/crm/EntityPage";
import { useDB } from "@/lib/crm-store";
import { money, monthStats, orderTotal, STATUS_LABEL, payLabel, SELLER_COMMISSION_RATE } from "@/lib/crm-logic";
import { isAdmin, useSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { monthLabel } from "@/components/crm/AdminOnly";
import { almatyParts } from "@/lib/opening-logic";
import { sellerMonths, sellerPerformance } from "@/lib/seller-performance";
import { NotificationSettings } from "@/components/crm/NotificationSettings";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { myPhoto } from "@/lib/employees.functions";

function MyAvatar({ name }: { name: string }) {
  const session = useSession();
  const fn = useServerFn(myPhoto);
  const q = useQuery({ queryKey: ["my-photo", session?.employee_id], queryFn: () => fn({ data: { token: session?.token ?? "" } }), enabled: !!session?.token, staleTime: 30 * 60 * 1000 });
  return q.data?.url
    ? <img src={q.data.url} alt={name} className="h-16 w-16 shrink-0 rounded-full object-cover" />
    : <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-accent text-2xl font-extrabold text-accent-foreground">{name[0]}</span>;
}

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: t("Менің сатушы аккаунтым — Aza Market") },
      { name: "description", content: t("Айлық айналымы, сату тарихы және нәтижелері бар сатушының жеке профилі.") },
      { property: "og:title", content: t("Менің сатушы аккаунтым — Aza Market") },
      { property: "og:description", content: t("Айлық айналымы, сату тарихы және нәтижелері бар сатушының жеке профилі.") },
    ],
  }),
  component: Profile,
});

function Profile() {
  useLanguage();
  const session = useSession();
  return isAdmin(session) ? <><NotificationSettings /><AdminProfile /></> : <><NotificationSettings /><SellerProfile /></>;
}

function SellerProfile() {
  useLanguage();
  const db = useDB();
  const session = useSession();
  const [month, setMonth] = useState(() => almatyParts(new Date()).date.slice(0, 7));
  const [daysOpen, setDaysOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  if (!session) return null;
  const eid = session.employee_id;
  const stats = sellerPerformance(db, eid, month);
  const st = monthStats(db, month, eid);
  const months = sellerMonths(db, eid);
  const cards = [
    { label: t("Сатушы ID"), value: session.seller_id, icon: BadgeCheck, bg: "pastel-1" },
    { label: t("Осы айдағы жалпы сатылымым"), value: money(stats.revenue), icon: Coins, bg: "pastel-2" },
    { label: t("Осы айда жұмысқа шыққан күнім"), value: `${stats.days.length}${t(" күн")}`, icon: CalendarCheck, bg: "pastel-3", clickable: true },
    { label: t("Айлық табыс"), value: money(stats.earnings), icon: Wallet, bg: "pastel-4" },
    { label: t("Бонус"), value: stats.bonuses, icon: Gift, bg: "pastel-1", caption: t("50 000 ₸-ден жоғары күндік сатылым үшін берілетін бонус.") },
  ];
  const itemsFor = (orderId: number) => db.order_items.filter((i) => i.order_id === orderId);
  const productName = (productId: number) => db.products.find((p) => p.product_id === productId)?.name ?? `#${productId}`;

  return (
    <div>
      <PageHeader title={t("Менің аккаунтым")} action={
        <Select value={month} onValueChange={(value) => { setMonth(value); setExpanded(null); }}>
          <SelectTrigger aria-label={t("Айды таңдау")} className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent>{months.map((m) => <SelectItem key={m} value={m}>{monthLabel(m)}</SelectItem>)}</SelectContent>
        </Select>
      } />
      <section className="mb-6 flex flex-wrap items-center gap-4 rounded-3xl border border-border bg-banner p-5 shadow-soft">
        <MyAvatar name={session.full_name} />
        <div className="min-w-0"><p className="truncate font-display text-xl font-extrabold">{session.full_name}</p><p className="break-words text-sm text-muted-foreground">{monthLabel(month)}</p></div>
      </section>
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => {
          const content = <><div className="flex items-center gap-4"><span className={`${c.bg} grid h-12 w-12 shrink-0 place-items-center rounded-2xl`}><c.icon className="h-5 w-5" /></span><div className="min-w-0 flex-1"><p className="truncate text-lg font-extrabold tracking-tight">{c.value}</p><p className="text-xs text-muted-foreground">{c.label}</p></div>{c.clickable && <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}</div>{c.caption && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{c.caption}</p>}</>;
          return c.clickable ? <button type="button" key={c.label} onClick={() => setDaysOpen(true)} aria-label={t("Жұмыс күндерін көру")} className="block rounded-3xl border border-border bg-card p-4 text-left shadow-soft transition hover:border-primary">{content}</button> : <div key={c.label} className="rounded-3xl border border-border bg-card p-4 shadow-soft">{content}</div>;
        })}
      </div>
      <SalesChart db={db} month={month} employeeId={eid} title={t("Менің айлық нәтижелерім")} />
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-soft lg:col-span-2">
          <h2 className="mb-3 text-lg font-bold">{t("Менің сату тарихым")}</h2>
          <div className="divide-y divide-border">
            {stats.history.length === 0 && <p className="py-3 text-sm text-muted-foreground">{t("Осы айда сату жоқ.")}</p>}
            {stats.history.map((o) => <div key={o.order_id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div className="min-w-0 flex-1"><p className="break-words font-semibold">#{o.order_id} · {itemsFor(o.order_id).map((i) => productName(i.product_id)).join(", ")}</p><p className="text-muted-foreground">{o.order_date} · {payLabel(o.payment_method)}</p></div><div className="flex flex-wrap items-center gap-3"><Pill tone={statusTone[o.status]}>{t(STATUS_LABEL[o.status])}</Pill><b>{money(orderTotal(db, o.order_id))}</b></div></div>)}
          </div>
        </section>
        <section className="min-w-0 rounded-3xl border border-border bg-card p-5 shadow-soft"><h2 className="mb-3 text-lg font-bold">{t("Менің ең көп сатылған тауарларым")}</h2><ul className="space-y-3">
          {st.products.length === 0 && <li className="text-sm text-muted-foreground">{t("Осы айда төленген сату жоқ.")}</li>}
          {st.products.slice(0, 5).map((p) => { const product = db.products.find((x) => x.product_id === p.product_id); return <li key={p.product_id} className="flex items-center gap-3">{product?.image_url && <img src={product.image_url} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />}<span className="min-w-0 flex-1 break-words text-sm font-medium">{productName(p.product_id)}</span><span className="shrink-0 text-right text-xs"><b className="block text-sm">{p.qty}{t(" дана")}</b>{money(p.revenue)}</span></li>; })}
        </ul></section>
      </div>
      <Dialog open={daysOpen} onOpenChange={setDaysOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{t("Менің жұмыс күндерім · ")}{monthLabel(month)}</DialogTitle></DialogHeader>
          <div className="flex flex-wrap justify-between gap-2 border-b border-border pb-3 text-sm"><span>{stats.days.length}{t(" күн")}</span><b>{t("Айлық табыс: ")}{money(stats.earnings)}</b></div>
          {stats.days.length === 0 && <p className="py-4 text-sm text-muted-foreground">{t("Осы айда аяқталған жұмыс күні жоқ.")}</p>}
          <div className="divide-y divide-border">{stats.days.map((day) => <div key={day.date}>
            <Button variant="ghost" aria-expanded={expanded === day.date} onClick={() => setExpanded(expanded === day.date ? null : day.date)} className="h-auto w-full justify-between gap-3 whitespace-normal py-4"><span>{day.date}</span><span className="flex items-center gap-2">{money(day.revenue)}<ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${expanded === day.date ? "rotate-180" : ""}`} /></span></Button>
            {expanded === day.date && <div className="pb-4">
              <div className="mb-3 space-y-1 text-xs text-muted-foreground">{day.sessions.map((s) => <p key={s.opening_id}>{t("Касса: ")}{s.time} – {s.close_time}</p>)}</div>
              {day.sales.length === 0 && <p className="text-sm text-muted-foreground">{t("Бұл күні төленген сату жоқ.")}</p>}
              {day.sales.map((o) => <div key={o.order_id} className="border-t border-border py-3 text-sm"><div className="flex flex-wrap justify-between gap-2"><b>#{o.order_id}</b><b>{money(orderTotal(db, o.order_id))}</b></div>{itemsFor(o.order_id).map((i) => <p key={i.order_item_id} className="mt-1 break-words">{productName(i.product_id)} · {i.quantity}{t(" дана × ")}{money(i.unit_price)}</p>)}<p className="mt-1 text-xs text-muted-foreground">{payLabel(o.payment_method)}</p></div>)}
            </div>}
          </div>)}</div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AdminProfile() {
  useLanguage();
  const db = useDB();
  const session = useSession();
  if (!session) return null;
  const eid = session.employee_id;
  const emp = db.employees.find((e) => e.employee_id === eid);
  const month = new Date().toISOString().slice(0, 7);
  const st = monthStats(db, month, eid);
  const earnings = SELLER_COMMISSION_RATE === null ? null : st.revenue * SELLER_COMMISSION_RATE;
  const history = db.orders.filter((o) => o.employee_id === eid).sort((a, b) => b.order_date.localeCompare(a.order_date) || b.order_id - a.order_id);
  const pname = (id: number) => db.products.find((p) => p.product_id === id);

  const cards = [
    { label: t("Сатушы ID"), value: session.seller_id, icon: BadgeCheck, bg: "pastel-1" },
    { label: t("Осы айдағы айналым"), value: money(st.revenue), icon: Coins, bg: "pastel-2" },
    { label: t("Осы айда аяқталған сатулар"), value: st.count, icon: ShoppingBag, bg: "pastel-3" },
    { label: t("Айлық табыс"), value: earnings === null ? t("Бапталмаған") : money(earnings), icon: Wallet, bg: "pastel-4" },
  ];

  return (
    <div>
      <PageHeader title={t("Менің аккаунтым")} />
      <section className="mb-6 flex flex-wrap items-center gap-4 rounded-3xl border border-border bg-banner p-5 shadow-soft">
        <MyAvatar name={emp?.full_name ?? session.full_name} />
        <div className="min-w-0">
          <p className="truncate font-display text-xl font-extrabold">{emp?.full_name ?? session.full_name}</p>
          <p className="break-words text-sm text-muted-foreground">{emp?.position ?? t("Сатушы")} · {emp?.email}</p>
        </div>
      </section>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="flex items-center gap-4 rounded-3xl border border-border bg-card p-4 shadow-soft">
            <span className={`${c.bg} grid h-12 w-12 shrink-0 place-items-center rounded-2xl`}><c.icon className="h-5 w-5" /></span>
            <div className="min-w-0">
              <p className="truncate text-lg font-extrabold tracking-tight">{c.value}</p>
              <p className="text-xs text-muted-foreground">{c.label}</p>
            </div>
          </div>
        ))}
      </div>
      {earnings === null && <p className="-mt-3 mb-6 text-xs text-muted-foreground">{t("Комиссия немесе жалақы ережесі әлі орнатылмаған, сондықтан тек айналым көрсетіледі.")}</p>}

      <SalesChart db={db} month={month} employeeId={eid} title={t("Осы айдағы менің нәтижелерім")} />

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="rounded-3xl border border-border bg-card p-5 shadow-soft lg:col-span-2">
          <h2 className="mb-3 text-lg font-bold">{t("Менің сату тарихым")}</h2>
          <div className="divide-y divide-border">
            {history.length === 0 && <p className="py-3 text-sm text-muted-foreground">{t("Әзірге сату жоқ.")}</p>}
            {history.slice(0, 15).map((o) => (
              <div key={o.order_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-semibold">#{o.order_id} · {db.order_items.filter((i) => i.order_id === o.order_id).map((i) => pname(i.product_id)?.name ?? `#${i.product_id}`).join(", ")}</p>
                  <p className="text-muted-foreground">{o.order_date} · {payLabel(o.payment_method)}</p>
                </div>
                <div className="flex items-center gap-3"><Pill tone={statusTone[o.status]}>{t(STATUS_LABEL[o.status])}</Pill><b className="hidden sm:inline">{money(orderTotal(db, o.order_id))}</b></div>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h2 className="mb-3 text-lg font-bold">{t("Менің ең көп сатылған тауарларым")}</h2>
          <ul className="space-y-3">
            {st.products.length === 0 && <li className="text-sm text-muted-foreground">{t("Осы айда төленген сату жоқ.")}</li>}
            {st.products.slice(0, 5).map((p) => {
              const pr = pname(p.product_id);
              return (
                <li key={p.product_id} className="flex items-center gap-3">
                  {pr?.image_url && <img src={pr.image_url} alt="" className="h-10 w-10 rounded-xl object-cover" />}
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{pr?.name ?? `#${p.product_id}`}</span>
                  <span className="text-right text-xs"><b className="block text-sm">{p.qty}{t(" дана")}</b>{money(p.revenue)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
