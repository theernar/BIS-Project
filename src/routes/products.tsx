import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";
import { EntityPage, Pill } from "@/components/crm/EntityPage";
import { useDB, getDB, setDB } from "@/lib/crm-store";
import { isLowStock, LOW_STOCK_THRESHOLD, money, nextId, type Product } from "@/lib/crm-logic";

export const Route = createFileRoute("/products")({
  head: () => ({
    meta: [
      { title: "Products & Inventory — Ordo CRM" },
      { name: "description", content: "Manage products, prices and stock with low-stock warnings." },
      { property: "og:title", content: "Products & Inventory — Ordo CRM" },
      { property: "og:description", content: "Manage products, prices and stock with low-stock warnings." },
    ],
  }),
  component: ProductsPage,
});

function ProductsPage() {
  const db = useDB();
  const cats = [...new Set(db.products.map((p) => p.category))].sort();
  const low = db.products.filter(isLowStock);
  return (
    <EntityPage<Product>
      title="Products"
      singular="Product"
      rows={db.products}
      idKey="product_id"
      searchText={(p) => `${p.product_id} ${p.name} ${p.category}`}
      filter={{
        label: "Category",
        options: [...cats.map((c) => ({ value: c, label: c })), { value: "__low", label: "Low stock" }],
        match: (r, v) => (v === "__low" ? isLowStock(r) : r.category === v),
      }}
      banner={
        low.length > 0 && (
          <div className="mb-5 flex items-center gap-3 rounded-3xl bg-warning px-5 py-4 text-sm text-warning-foreground">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span><b>{low.length} product{low.length > 1 ? "s" : ""}</b> below {LOW_STOCK_THRESHOLD} units: {low.map((p) => p.name).join(", ")}</span>
          </div>
        )
      }
      columns={[
        { label: "ID", render: (p) => <span className="text-muted-foreground">#{p.product_id}</span> },
        { label: "Name", render: (p) => <span className="font-semibold">{p.name}</span> },
        { label: "Category", render: (p) => <Pill>{p.category}</Pill> },
        { label: "Price", render: (p) => money(p.price) },
        {
          label: "Stock",
          render: (p) => (isLowStock(p) ? <Pill tone="warning"><AlertTriangle className="h-3 w-3" />{p.stock_qty} low</Pill> : <span>{p.stock_qty}</span>),
        },
      ]}
      fields={[
        { key: "name", label: "Name" },
        { key: "category", label: "Category" },
        { key: "price", label: "Price", type: "number", step: "0.01" },
        { key: "stock_qty", label: "Stock quantity", type: "number", step: "1" },
      ]}
      onSave={(v, id) => {
        const price = Number(v.price), stock = Number(v.stock_qty);
        if (!(price >= 0)) return "Price must be 0 or more";
        if (!Number.isInteger(stock) || stock < 0) return "Stock must be a whole number ≥ 0";
        const d = getDB();
        const row = { name: v.name.trim(), category: v.category.trim(), price, stock_qty: stock };
        setDB({
          ...d,
          products: id
            ? d.products.map((p) => (p.product_id === id ? { ...p, ...row } : p))
            : [...d.products, { product_id: nextId(d.products, "product_id"), ...row }],
        });
        return null;
      }}
      onDelete={(id) => {
        const d = getDB();
        if (d.order_items.some((i) => i.product_id === id)) return "Product is used in orders — remove those items first";
        setDB({ ...d, products: d.products.filter((p) => p.product_id !== id) });
        return null;
      }}
    />
  );
}
