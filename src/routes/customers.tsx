import { createFileRoute } from "@tanstack/react-router";
import { EntityPage } from "@/components/crm/EntityPage";
import { useDB, getDB, setDB } from "@/lib/crm-store";
import { nextId, type Customer } from "@/lib/crm-logic";

export const Route = createFileRoute("/customers")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Клиенттер — Ordo CRM" },
      { name: "description", content: "Клиент компанияларын, байланыстарын және қалаларын басқару." },
      { property: "og:title", content: "Клиенттер — Ordo CRM" },
      { property: "og:description", content: "Клиент компанияларын, байланыстарын және қалаларын басқару." },
    ],
  }),
  component: CustomersPage,
});

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

function CustomersPage() {
  const db = useDB();
  const cities = [...new Set(db.customers.map((c) => c.city))].sort();
  return (
    <EntityPage<Customer>
      title="Клиенттер"
      singular="Клиент"
      rows={db.customers}
      idKey="customer_id"
      searchText={(c) => `${c.customer_id} ${c.company_name} ${c.email} ${c.city}`}
      filter={{ label: "Қала", options: cities.map((c) => ({ value: c, label: c })), match: (r, v) => r.city === v }}
      columns={[
        { label: "ID", render: (c) => <span className="text-muted-foreground">#{c.customer_id}</span> },
        { label: "Компания", render: (c) => <span className="font-semibold">{c.company_name}</span> },
        { label: "Эл. пошта", render: (c) => c.email },
        { label: "Қала", render: (c) => c.city },
      ]}
      fields={[
        { key: "company_name", label: "Компания атауы" },
        { key: "email", label: "Эл. пошта", type: "email" },
        { key: "city", label: "Қала" },
      ]}
      onSave={(v, id) => {
        if (!emailOk(v.email)) return "Дұрыс эл. поштаны енгізіңіз";
        const d = getDB();
        const row = { company_name: v.company_name.trim(), email: v.email.trim(), city: v.city.trim() };
        setDB({
          ...d,
          customers: id
            ? d.customers.map((c) => (c.customer_id === id ? { ...c, ...row } : c))
            : [...d.customers, { customer_id: nextId(d.customers, "customer_id"), ...row }],
        });
        return null;
      }}
      onDelete={(id) => {
        const d = getDB();
        if (d.orders.some((o) => o.customer_id === id)) return "Клиенттің тапсырыстары бар — алдымен оларды жойыңыз";
        setDB({ ...d, customers: d.customers.filter((c) => c.customer_id !== id) });
        return null;
      }}
    />
  );
}
