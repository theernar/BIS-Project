import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Boxes, Building2, Coins, ShoppingCart, TrendingUp, Users } from "lucide-react";
import { useDB } from "@/lib/crm-store";
import { inventoryValue, isLowStock, money, orderTotal } from "@/lib/crm-logic";
import { Pill, statusTone } from "@/components/crm/EntityPage";
import { PageHeader } from "@/components/crm/AppShell";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Ordo CRM | ERP" },
      { name: "description", content: "Overview of customers, employees, products, orders and inventory value." },
      { property: "og:title", content: "Dashboard — Ordo CRM | ERP" },
      { property: "og:description", content: "Overview of customers, employees, products, orders and inventory value." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const db = useDB();
  const revenue = db.orders.filter((o) => o.status === "Paid").reduce((s, o) => s + orderTotal(db, o.order_id), 0);
  const stats = [
    { label: "Total Customers", value: db.customers.length, icon: Building2, bg: "pastel-1", to: "/customers" },
    { label: "Total Employees", value: db.employees.length, icon: Users, bg: "pastel-2", to: "/employees" },
    { label: "Total Products", value: db.products.length, icon: Boxes, bg: "pastel-3", to: "/products" },
    { label: "Total Orders", value: db.orders.length, icon: ShoppingCart, bg: "pastel-4", to: "/orders" },
    { label: "Inventory Value", value: money(inventoryValue(db)), icon: Coins, bg: "pastel-5", to: "/products" },
  ] as const;
  const recent = [...db.orders].sort((a, b) => b.order_date.localeCompare(a.order_date) || b.order_id - a.order_id).slice(0, 6);
  const low = db.products.filter(isLowStock);
  const cname = (id: number) => db.customers.find((c) => c.customer_id === id)?.company_name ?? `#${id}`;
  const ename = (id: number) => db.employees.find((e) => e.employee_id === id)?.full_name ?? `#${id}`;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        action={
          <Button asChild variant="lime" size="lg" className="rounded-full">
            <Link to="/orders">+ New order</Link>
          </Button>
        }
      />
      <Link to="/orders" className="mb-8 flex items-center gap-3 rounded-3xl border border-border bg-banner px-5 py-4 shadow-soft">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground"><TrendingUp className="h-4 w-4" /></span>
        <span className="min-w-0 flex-1 truncate font-semibold">Paid revenue: {money(revenue)}</span>
        <ArrowRight className="h-4 w-4 shrink-0" />
      </Link>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
            <h2 className="text-lg font-bold">Recent Orders</h2>
            <Link to="/orders" className="text-sm font-medium text-muted-foreground hover:text-foreground">View all →</Link>
          </div>
          <div className="divide-y divide-border">
            {recent.map((o) => (
              <div key={o.order_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-semibold">#{o.order_id} · {cname(o.customer_id)}</p>
                  <p className="truncate text-muted-foreground">{o.order_date} · {ename(o.employee_id)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Pill tone={statusTone[o.status]}>{o.status}</Pill>
                  <b className="hidden sm:inline">{money(orderTotal(db, o.order_id))}</b>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <h2 className="mb-3 text-lg font-bold">Activity & Alerts</h2>
          <ul className="space-y-3 text-sm">
            {low.map((p) => (
              <li key={p.product_id} className="flex items-start gap-3 rounded-2xl bg-warning p-3 text-warning-foreground">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span><b>{p.name}</b> is low on stock ({p.stock_qty} left)</span>
              </li>
            ))}
            {recent.slice(0, 4).map((o) => (
              <li key={o.order_id} className="flex items-start gap-3 rounded-2xl bg-muted p-3">
                <ShoppingCart className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span>Order <b>#{o.order_id}</b> for {cname(o.customer_id)} is <b>{o.status}</b></span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
