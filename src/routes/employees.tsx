import { t, useLanguage } from "@/lib/i18n";
import { createFileRoute } from "@tanstack/react-router";
import { EntityPage } from "@/components/crm/EntityPage";
import { AdminOnly } from "@/components/crm/AdminOnly";
import { useDB, getDB, setDB } from "@/lib/crm-store";
import { nextId, type Employee } from "@/lib/crm-logic";

export const Route = createFileRoute("/employees")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: t("Қызметкерлер — Aza Market") },
      { name: "description", content: t("Командаңызды, лауазымдарды және байланыстарды басқару.") },
      { property: "og:title", content: t("Қызметкерлер — Aza Market") },
      { property: "og:description", content: t("Командаңызды, лауазымдарды және байланыстарды басқару.") },
    ],
  }),
  component: () => <AdminOnly><EmployeesPage /></AdminOnly>,
});

function EmployeesPage() {
  useLanguage();
  const db = useDB();
  const positions = [...new Set(db.employees.map((e) => e.position))].sort();
  return (
    <EntityPage<Employee>
      title={t("Қызметкерлер")}
      singular={t("Қызметкер")}
      rows={db.employees}
      idKey="employee_id"
      searchText={(e) => `${e.employee_id} ${e.full_name} ${e.position} ${e.email}`}
      filter={{ label: t("Лауазым"), options: positions.map((p) => ({ value: p, label: p })), match: (r, v) => r.position === v }}
      columns={[
        { label: "ID", render: (e) => <span className="text-muted-foreground">#{e.employee_id}</span> },
        { label: t("Аты-жөні"), render: (e) => <span className="font-semibold">{e.full_name}</span> },
        { label: t("Лауазым"), render: (e) => e.position },
        { label: t("Эл. пошта"), render: (e) => e.email },
      ]}
      fields={[
        { key: "full_name", label: t("Аты-жөні") },
        { key: "position", label: t("Лауазым") },
        { key: "email", label: t("Эл. пошта"), type: "email" },
      ]}
      onSave={(v, id) => {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return t("Дұрыс эл. поштаны енгізіңіз");
        const d = getDB();
        const row = { full_name: v.full_name.trim(), position: v.position.trim(), email: v.email.trim() };
        setDB({
          ...d,
          employees: id
            ? d.employees.map((e) => (e.employee_id === id ? { ...e, ...row } : e))
            : [...d.employees, { employee_id: nextId(d.employees, "employee_id"), ...row }],
        });
        return null;
      }}
      onDelete={(id) => {
        const d = getDB();
        if (d.orders.some((o) => o.employee_id === id)) return t("Қызметкер тапсырыстарға тағайындалған — алдымен оларды басқаға беріңіз");
        setDB({ ...d, employees: d.employees.filter((e) => e.employee_id !== id) });
        return null;
      }}
    />
  );
}
