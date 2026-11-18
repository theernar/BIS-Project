import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronDown, Copy, ImagePlus, Maximize2, Pencil, Trash2, X } from "lucide-react";
import { t, useLanguage } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pill } from "@/components/crm/EntityPage";
import { useDB } from "@/lib/crm-store";
import { useIsAdmin } from "@/lib/session";
import { isLowStock, money, type DB, type Product } from "@/lib/crm-logic";
import { compatLabel, normCategory } from "@/lib/product-catalog";
import { purchaseHistory, soldQty, stockHistory, unitProfit } from "@/lib/product-details";

const fmtDate = (s: string) => { const d = new Date(s); return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString("ru-RU"); };
const fmtDateTime = (s: string) => { const d = new Date(s); return Number.isNaN(d.getTime()) ? s : d.toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" }); };
const who = (db: DB, id: number) => db.employees.find((e) => e.employee_id === id)?.full_name ?? `#${id}`;

type Props = { product: Product | undefined; open: boolean; onClose: () => void; onEdit: (p: Product) => void; onDuplicate: (p: Product) => void; onDelete: (p: Product) => void };

export function ProductDetailsDialog({ product, open, onClose, onEdit, onDuplicate, onDelete }: Props) {
  useLanguage();
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-foreground/30 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[92dvh] w-[calc(100vw-1.5rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 lg:w-[80vw] lg:max-w-[1280px]">
          {product ? <Body product={product} onEdit={onEdit} onDuplicate={onDuplicate} onDelete={onDelete} /> : (
            <div className="p-10 text-center"><DialogPrimitive.Title className="text-lg font-bold">{t("Тауар табылмады")}</DialogPrimitive.Title></div>
          )}
          <DialogPrimitive.Close aria-label={t("Жабу")} className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-soft hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function Body({ product: p, onEdit, onDuplicate, onDelete }: { product: Product } & Pick<Props, "onEdit" | "onDuplicate" | "onDelete">) {
  const db = useDB();
  const admin = useIsAdmin();
  const [zoom, setZoom] = useState(false);
  const [more, setMore] = useState(false);
  const images = [p.image_url].filter(Boolean);
  const [img, setImg] = useState(0);
  const profit = unitProfit(p);
  const sold = soldQty(db, p.product_id);
  const purchases = purchaseHistory(db, p.product_id);
  const moves = stockHistory(db, p.product_id);
  const last = purchases[0];
  const status = p.stock_qty === 0 ? <Pill tone="destructive">{t("Қоймада жоқ")}</Pill> : isLowStock(p) ? <Pill tone="warning">{t("Қоры аз")}</Pill> : <Pill tone="success">{t("Қоймада бар")}</Pill>;
  const extra = [
    [t("Бренд"), p.brand], [t("Үйлесімді модельдер"), (p.models ?? []).join(", ")], [t("Санат"), t(normCategory(p.category))], ["SKU", p.sku], [t("Штрихкод"), p.barcode],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* images */}
          <div className="space-y-3">
            <button type="button" disabled={!images.length} onClick={() => setZoom(true)} className="group relative block aspect-square w-full overflow-hidden rounded-3xl border border-border bg-muted">
              {images.length ? <img src={images[img]} alt={p.name} className="h-full w-full object-contain p-4" /> : <span className="grid h-full place-items-center text-muted-foreground"><ImagePlus className="h-12 w-12" /></span>}
              {images.length > 0 && <span className="absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-card/90 shadow-soft opacity-0 transition-opacity group-hover:opacity-100"><Maximize2 className="h-4 w-4" /></span>}
            </button>
            {images.length > 0 && <div className="flex gap-2">{images.map((src, i) => (
              <button key={i} type="button" onClick={() => setImg(i)} className={`h-16 w-16 overflow-hidden rounded-xl border-2 bg-muted ${i === img ? "border-accent" : "border-transparent"}`}><img src={src} alt="" className="h-full w-full object-cover" /></button>
            ))}</div>}
          </div>

          {/* info */}
          <div className="min-w-0 space-y-6">
            <div className="space-y-2 pr-10">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{p.brand && <span>{p.brand}</span>}<span>{t(normCategory(p.category))}</span>{status}</div>
              <DialogPrimitive.Title className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">{p.name}</DialogPrimitive.Title>
              <DialogPrimitive.Description className="text-sm text-muted-foreground">{(p.models ?? []).length ? (p.models ?? []).join(", ") : compatLabel(p)}</DialogPrimitive.Description>
              <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1 text-sm"><span><span className="text-muted-foreground">SKU: </span><b>{p.sku || "—"}</b></span><span><span className="text-muted-foreground">{t("Штрихкод")}: </span><b>{p.barcode || "—"}</b></span></div>
            </div>

            {/* finance */}
            <div className={`grid gap-3 ${admin ? "sm:grid-cols-3" : ""}`}>
              <Metric label={t("Сату бағасы")} value={money(p.price)} />
              {admin && <Metric label={t("Өзіндік құны")} value={p.cost_price > 0 ? money(p.cost_price) : t("Көрсетілмеген")} />}
              {admin && <div className="rounded-2xl border border-success bg-success/40 p-4">
                <p className="text-xs font-medium text-muted-foreground">{t("Пайда")}</p>
                {profit ? <><p className={`font-display text-xl font-extrabold ${profit.profit < 0 ? "text-destructive" : "text-success-foreground"}`}>{profit.profit >= 0 ? "+" : ""}{money(profit.profit)}</p><p className="text-xs text-muted-foreground">{t("Маржа")}: {profit.margin.toFixed(1)}%</p></> : <p className="text-sm font-medium text-muted-foreground">{t("Өзіндік құны жоқ — есептелмейді")}</p>}
              </div>}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {admin && <Card title={t("Сатып алу ақпараты")}>
                <Row k={t("Сатып алынған күні")} v={last ? fmtDate(last.date) : null} />
                <Row k={t("Жеткізуші")} v={p.supplier_name || null} />
                <Row k={t("Сатып алу құжатының нөмірі")} v={last ? `#${last.procurement_id}` : null} />
                <Row k={t("Қабылдаған қызметкер")} v={last ? who(db, last.employee_id) : null} />
                <Row k={t("Сатып алынған саны")} v={last ? `${last.received} / ${last.ordered}${t(" дана")}` : null} />
                <Row k={t("Сатып алу құны")} v={p.cost_price > 0 ? money(p.cost_price) : null} />
              </Card>}
              <Card title={t("Қойма ақпараты")}>
                <Row k={t("Қолжетімді саны")} v={`${p.stock_qty}${t(" дана")}`} />
                <Row k={t("Сатылған саны")} v={`${sold}${t(" дана")}`} />
                {admin && <Row k={t("Барлығы қабылданды")} v={`${purchases.reduce((s, x) => s + x.received, 0)}${t(" дана")}`} />}
                <p className="pt-2 text-xs text-muted-foreground">{t("Филиалдар бойынша қор базада жүргізілмейді — жалпы қор көрсетілген.")}</p>
              </Card>
            </div>

            <div>
              <h3 className="mb-2 font-display text-base font-bold">{t("Сипаттамасы")}</h3>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{p.description || t("Көрсетілмеген")}</p>
              {extra.length > 0 && <div className="mt-3 rounded-2xl border border-border">
                <button type="button" onClick={() => setMore((m) => !m)} className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold">{t("Қосымша ақпарат")}<ChevronDown className={`h-4 w-4 transition-transform ${more ? "rotate-180" : ""}`} /></button>
                {more && <div className="border-t border-border px-4 py-2">{extra.map(([k, v]) => <Row key={k} k={k} v={v} />)}</div>}
              </div>}
            </div>
          </div>
        </div>

        {/* history */}
        <Tabs defaultValue="stock" className="mt-8">
          <TabsList className="h-auto flex-wrap justify-start rounded-full">
            <TabsTrigger value="stock" className="rounded-full">{t("Қойма тарихы")}</TabsTrigger>
            <TabsTrigger value="price" className="rounded-full">{t("Баға тарихы")}</TabsTrigger>
            {admin && <TabsTrigger value="purchase" className="rounded-full">{t("Сатып алу тарихы")}</TabsTrigger>}
            <TabsTrigger value="changes" className="rounded-full">{t("Өзгерістер тарихы")}</TabsTrigger>
          </TabsList>
          <TabsContent value="stock">
            <Table head={[t("Күні"), t("Кіріс"), t("Шығыс"), t("Қалдық"), t("Құжат"), t("Қызметкер")]} rows={moves.map((m) => [fmtDateTime(m.date), m.kind === "in" ? `+${m.qty}` : "", m.kind === "out" ? `−${m.qty}` : "", m.after ?? "—", m.ref, who(db, m.employee_id)])} />
          </TabsContent>
          <TabsContent value="price"><Empty /></TabsContent>
          {admin && <TabsContent value="purchase">
            <Table head={[t("Күні"), t("Жеткізуші"), t("Тапсырыс"), t("Қабылданды"), t("Құжат"), t("Қызметкер")]} rows={purchases.map((x) => [fmtDate(x.date), p.supplier_name || "—", x.ordered, x.received, `#${x.procurement_id}`, who(db, x.employee_id)])} />
          </TabsContent>}
          <TabsContent value="changes"><Empty /></TabsContent>
        </Tabs>
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-border bg-card px-5 py-4 sm:px-8">
        <Button variant="outline" className="rounded-full text-destructive hover:text-destructive" onClick={() => onDelete(p)}><Trash2 className="h-4 w-4" />{t("Жою")}</Button>
        <Button variant="outline" className="rounded-full" onClick={() => onDuplicate(p)}><Copy className="h-4 w-4" />{t("Көшірмесін жасау")}</Button>
        <Button variant="lime" className="rounded-full" onClick={() => onEdit(p)}><Pencil className="h-4 w-4" />{t("Өңдеу")}</Button>
      </div>

      <DialogPrimitive.Root open={zoom} onOpenChange={setZoom}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-foreground/70 backdrop-blur-sm" />
          <DialogPrimitive.Content className="fixed inset-4 z-[60] grid place-items-center outline-none" onClick={() => setZoom(false)}>
            <DialogPrimitive.Title className="sr-only">{p.name}</DialogPrimitive.Title>
            <img src={images[img]} alt={p.name} className="max-h-full max-w-full rounded-2xl bg-card object-contain" />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl border border-border bg-background p-4"><p className="text-xs font-medium text-muted-foreground">{label}</p><p className="font-display text-xl font-extrabold">{value}</p></div>;
}
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-border p-4"><h3 className="mb-2 font-display text-sm font-bold">{title}</h3><div className="divide-y divide-border">{children}</div></section>;
}
function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex items-baseline justify-between gap-4 py-2 text-sm"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium">{v ?? "—"}</span></div>;
}
function Empty() {
  useLanguage();
  return <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{t("Бұл тарих әлі жазылмаған.")}</div>;
}
function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  if (!rows.length) return <Empty />;
  return <div className="overflow-x-auto rounded-2xl border border-border"><table className="w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr>{head.map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead><tbody className="divide-y divide-border">{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="whitespace-nowrap px-3 py-2">{c}</td>)}</tr>)}</tbody></table></div>;
}
