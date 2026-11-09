import { createFileRoute } from "@tanstack/react-router";
import { EntityPage, Pill, statusTone } from "@/components/crm/EntityPage";
import { useDB } from "@/lib/crm-store";
import { money, orderTotal, ORDER_STATUSES, PAYMENT_METHODS, STATUS_LABEL, payLabel, type PaymentMethod, type Order, type OrderStatus } from "@/lib/crm-logic";
import { deleteOrder, saveOrder } from "@/lib/crm-actions";

export const Route = createFileRoute("/orders")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Тапсырыстар — Ordo CRM" },
      { name: "description", content: "Тапсырыстардың мәртебесі мен сомасын бақылаңыз." },
      { property: "og:title", content: "Тапсырыстар — Ordo CRM" },
      { property: "og:description", content: "Тапсырыстардың мәртебесі мен сомасын бақылаңыз." },
    ],
  }),
  component: OrdersPage,
});

function OrdersPage() {
  const db = useDB();
  const ename = (id: number) => db.employees.find((e) => e.employee_id === id)?.full_name ?? `#${id}`;
  return (
    <>
      <EntityPage<Order>
        title="Тапсырыстар"
        singular="Тапсырыс"
        rows={[...db.orders].sort((a, b) => b.order_id - a.order_id)}
        idKey="order_id"
        searchText={(o) => `${o.order_id} ${o.order_date} ${o.status} ${ename(o.employee_id)}`}
        filter={{ label: "Мәртебе", options: ORDER_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })), match: (r, v) => r.status === v }}
        columns={[
          { label: "ID", render: (o) => <span className="text-muted-foreground">#{o.order_id}</span> },
          { label: "Күні", render: (o) => o.order_date },
          { label: "Қызметкер", render: (o) => ename(o.employee_id) },
          { label: "Мәртебе", render: (o) => <Pill tone={statusTone[o.status]}>{STATUS_LABEL[o.status]}</Pill> },
          { label: "Тауарлар", render: (o) => db.order_items.filter((i) => i.order_id === o.order_id).length },
          { label: "Барлығы", render: (o) => <b>{money(orderTotal(db, o.order_id))}</b> },
        ]}
        fields={[
          { key: "order_date", label: "Тапсырыс күні", type: "date" },
          { key: "status", label: "Мәртебе", type: "select", options: ORDER_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })) },
          { key: "employee_id", label: "Қызметкер", type: "select", options: db.employees.map((e) => ({ value: String(e.employee_id), label: e.full_name })) },
          { key: "payment_method", label: "Төлем әдісі", type: "select", options: PAYMENT_METHODS.map((m) => ({ value: m, label: payLabel(m) })) },
        ]}
        defaults={() => ({ order_date: new Date().toISOString().slice(0, 10), status: "New", employee_id: "", payment_method: "Cash" })}
        onSave={(v, id) =>
          saveOrder({ order_date: v.order_date, status: v.status as OrderStatus, employee_id: Number(v.employee_id), payment_method: (v.payment_method || null) as PaymentMethod | null }, id)
        }
        onDelete={deleteOrder}

      />
    </>
  );
}
