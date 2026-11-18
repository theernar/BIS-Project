import { t, useLanguage } from "@/lib/i18n";
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, AlertTriangle, ImagePlus, PackageX, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/crm/AppShell";
import { Pill } from "@/components/crm/EntityPage";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDB, getDB, setDB } from "@/lib/crm-store";
import { useIsAdmin } from "@/lib/session";
import { isLowStock, LOW_STOCK_THRESHOLD, money, nextId, type Product } from "@/lib/crm-logic";

type Form = {
  name: string;
  category: string;
  supplier_name: string;
  cost_price: string;
  price: string;
  stock_qty: string;
  image_url: string;
  description: string;
};

const emptyForm: Form = { name: "", category: "", supplier_name: "", cost_price: "", price: "", stock_qty: "", image_url: "", description: "" };

const toForm = (p: Product): Form => ({
  name: p.name,
  category: p.category,
  supplier_name: p.supplier_name,
  cost_price: String(p.cost_price || ""),
  price: String(p.price),
  stock_qty: String(p.stock_qty),
  image_url: p.image_url,
  description: p.description,
});

export function ProductWorkspace({ productId }: { productId?: string }) {
  useLanguage();
  const navigate = useNavigate();
  const db = useDB();
  const admin = useIsAdmin();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [stock, setStock] = useState("all");
  const [sort, setSort] = useState("default");
  const [editing, setEditing] = useState<{ id?: number; form: Form } | null>(null);
  const viewing = db.products.find((p) => String(p.product_id) === productId);
  const fileRef = useRef<HTMLInputElement>(null);

  const cats = useMemo(() => [...new Set(db.products.map((p) => p.category))].sort(), [db.products]);
  const low = db.products.filter(isLowStock);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = db.products.filter((p) => {
      if (needle && !`${p.name} ${p.category} ${admin ? p.supplier_name : ""}`.toLowerCase().includes(needle)) return false;
      if (cat !== "all" && p.category !== cat) return false;
      if (stock === "in" && p.stock_qty <= 0) return false;
      if (stock === "low" && !isLowStock(p)) return false;
      if (stock === "out" && p.stock_qty > 0) return false;
      return true;
    });
    if (sort === "asc") return [...list].sort((a, b) => a.price - b.price);
    if (sort === "desc") return [...list].sort((a, b) => b.price - a.price);
    if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [db.products, q, cat, stock, sort]);

  const set = (k: keyof Form, v: string) => setEditing((e) => (e ? { ...e, form: { ...e.form, [k]: v } } : e));

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      toast.error(t("Сурет тым үлкен — 2 МБ-тан кіші сурет таңдаңыз"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => set("image_url", String(reader.result));
    reader.readAsDataURL(f);
  };

  const save = () => {
    if (!editing) return;
    const f = editing.form;
    const fail = (msg: string): void => {
      toast.error(msg);
    };
    if (!f.name.trim()) return fail(t("Атауы міндетті"));
    if (!f.category.trim()) return fail(t("Санаты міндетті"));
    const price = Number(f.price);
    const cost = f.cost_price === "" ? 0 : Number(f.cost_price);
    const qty = Number(f.stock_qty === "" ? "0" : f.stock_qty);
    if (!(price >= 0)) return fail(t("Сату бағасы 0 немесе одан көп болуы керек"));
    if (!(cost >= 0)) return fail(t("Сатып алу бағасы 0 немесе одан көп болуы керек"));
    if (!Number.isInteger(qty) || qty < 0) return fail(t("Қор 0-ден кем емес бүтін сан болуы керек"));

    const d = getDB();
    const row = {
      name: f.name.trim(),
      category: f.category.trim(),
      supplier_name: f.supplier_name.trim(),
      cost_price: cost,
      price,
      stock_qty: qty,
      image_url: f.image_url.trim(),
      description: f.description.trim(),
    };
    setDB({
      ...d,
      products: editing.id
        ? d.products.map((p) => (p.product_id === editing.id ? { ...p, ...row } : p))
        : [...d.products, { product_id: nextId(d.products, "product_id"), ...row }],
    });
    toast.success(`${t("Тауар ")}${editing.id ? t("жаңартылды") : t("қосылды")}`);
    setEditing(null);
  };

  const del = (p: Product) => {
    if (!confirm(`"${p.name}${t("\" тауарын жою керек пе?")}`)) return;
    const d = getDB();
    if (d.order_items.some((i) => i.product_id === p.product_id)) {
      toast.error(t("Тауар сату тарихында қолданылғандықтан, оны жоюға болмайды"));
      return;
    }
    if (d.procurements?.some((g) => g.lines.some((l) => l.product_id === p.product_id))) {
      toast.error(t("Тауар толықтыру тапсырысында қолданылғандықтан, оны жоюға болмайды"));
      return;
    }
    setDB({ ...d, products: d.products.filter((x) => x.product_id !== p.product_id) });
    if (productId) void navigate({ to: "/products" });
    toast.success(t("Тауар жойылды"));
  };

  return (
    <div>
      {!productId && <>
      <PageHeader
        title={t("Тауарлар")}
        action={
          <Button variant="lime" size="lg" className="rounded-full" onClick={() => setEditing({ form: emptyForm })}>
            <Plus className="h-4 w-4" />{t(" Тауар қосу ")}</Button>
        }
      />

      {low.length > 0 && (
        <div className="mb-5 flex items-center gap-3 rounded-3xl bg-warning px-5 py-4 text-sm text-warning-foreground">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>
            <b>{low.length}{t(" тауар")}</b> {LOW_STOCK_THRESHOLD}{t(" данадан аз:")}{" "}
            {low.map((p) => p.name).join(", ")}
          </span>
        </div>
      )}

      {/* toolbar */}
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Тауарларды іздеу…")} className="h-10 rounded-full bg-card pl-10" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:flex">
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger aria-label={t("Санат")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("Барлық санаттар")}</SelectItem>
              {cats.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={stock} onValueChange={setStock}>
            <SelectTrigger aria-label={t("Қор")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("Кез келген қор")}</SelectItem>
              <SelectItem value="in">{t("Қоймада бар")}</SelectItem>
              <SelectItem value="low">{t("Қоры аз")}</SelectItem>
              <SelectItem value="out">{t("Қоймада жоқ")}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger aria-label={t("Сұрыптау")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="default">{t("Әдепкі рет")}</SelectItem>
              <SelectItem value="asc">{t("Баға: арзаннан қымбатқа")}</SelectItem>
              <SelectItem value="desc">{t("Баға: қымбаттан арзанға")}</SelectItem>
              <SelectItem value="name">{t("Атауы А–Я")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* card grid */}
      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-border bg-card p-16 text-center shadow-soft">
          <PackageX className="h-10 w-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{t("Ештеңе табылмады. Іздеуді немесе сүзгілерді өзгертіп көріңіз.")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 xl:grid-cols-4 2xl:grid-cols-5">
          {visible.map((p) => (
            <article
              key={p.product_id}

              className="group cursor-pointer overflow-hidden rounded-3xl border border-border bg-card shadow-soft transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="relative aspect-square overflow-hidden bg-muted">
                <Link to="/products/$productId" params={{ productId: String(p.product_id) }} aria-label={`${p.name}${t(" — мәліметтер")}`} className="absolute inset-0 z-10" />
                {p.image_url ? (
                  <img
                    src={p.image_url}
                    alt={p.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <ImagePlus className="h-10 w-10" />
                  </div>
                )}
                {isLowStock(p) && (
                  <span className="absolute left-3 top-3">
                    <Pill tone="warning"><AlertTriangle className="h-3 w-3" />{t("Қоры аз")}</Pill>
                  </span>
                )}
                {p.stock_qty === 0 && (
                  <span className="absolute left-3 top-3">
                    <Pill tone="destructive">{t("Қоймада жоқ")}</Pill>
                  </span>
                )}
                <div className="absolute right-2 top-2 z-20 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button
                    size="icon" variant="secondary" className="h-8 w-8 rounded-full shadow" aria-label={t("Өңдеу")}
                    onClick={(e) => { e.stopPropagation(); setEditing({ id: p.product_id, form: toForm(p) }); }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon" variant="secondary" className="h-8 w-8 rounded-full text-destructive shadow hover:text-destructive" aria-label={t("Жою")}
                    onClick={(e) => { e.stopPropagation(); del(p); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div className="space-y-1.5 p-4">
                <Link to="/products/$productId" params={{ productId: String(p.product_id) }} className="block truncate text-sm font-semibold" title={p.name}>{p.name}</Link>
                <p className="text-xs text-muted-foreground">{p.category}</p>
                <div className="flex items-end justify-between gap-2 pt-1">
                  <span className="text-lg font-bold tracking-tight text-primary">{money(p.price)}</span>
                  <span className={`text-xs font-medium ${isLowStock(p) ? "text-warning-foreground" : "text-muted-foreground"}`}>
                    {p.stock_qty}{t(" дана ")}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      </>}
      {productId && (
        <div className="min-h-[calc(100dvh-10rem)]">
          <Button asChild variant="outline" className="mb-6 rounded-full"><Link to="/products"><ArrowLeft className="h-4 w-4" />{t(" Тауарларға оралу")}</Link></Button>
          {viewing ? <>
            <PageHeader title={viewing.name} action={<div className="flex gap-2"><Button variant="lime" onClick={() => setEditing({ id: viewing.product_id, form: toForm(viewing) })}><Pencil className="h-4 w-4" />{t(" Өңдеу")}</Button><Button variant="outline" aria-label={t("Жою")} onClick={() => del(viewing)}><Trash2 className="h-4 w-4" /></Button></div>} />
            <div className="grid items-start gap-8 lg:grid-cols-2">
              <div className="aspect-square overflow-hidden rounded-3xl bg-muted">
                {viewing.image_url ? <img src={viewing.image_url} alt={viewing.name} className="h-full w-full object-contain" /> : <div className="grid h-full place-items-center"><ImagePlus className="h-12 w-12 text-muted-foreground" /></div>}
              </div>
              <div className="min-w-0 space-y-8">
                <section className="space-y-5 border-b border-border pb-6"><h2 className="text-lg font-bold">{t("Тауар мәліметтері")}</h2><Detail label={t("Түпнұсқа атауы")} value={viewing.name} /><Detail label={t("Санат")} value={viewing.category || t("Көрсетілмеген")} />{admin && <Detail label={t("Сатып алу көзі")} value={viewing.supplier_name || t("Көрсетілмеген")} />}</section>
                <section className="grid grid-cols-1 gap-5 border-b border-border pb-6 sm:grid-cols-2">{admin && <Detail label={t("Сатып алу бағасы")} value={Number.isFinite(viewing.cost_price) ? money(viewing.cost_price) : t("Көрсетілмеген")} />}<Detail label={t("Сату бағасы")} value={money(viewing.price)} strong /><Detail label={t("Қордағы жалпы саны")} value={`${viewing.stock_qty}${t(" дана")}`} /></section>
                <section><h2 className="mb-3 text-lg font-bold">{t("Тауар сипаттамасы")}</h2><p className="whitespace-pre-wrap break-words leading-relaxed text-muted-foreground">{viewing.description || t("Көрсетілмеген")}</p></section>
              </div>
            </div>
          </> : <h1 className="text-2xl font-bold">{t("Тауар табылмады")}</h1>}
        </div>
      )}

      {/* add / edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing?.id ? `#${editing.id}${t(" тауарын өңдеу")}` : t("Тауар қосу")}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="grid gap-4">
              {/* image */}
              <div className="grid gap-1.5">
                <Label>{t("Тауар суреті")}</Label>
                <div className="flex items-start gap-3">
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-border bg-muted">
                    {editing.form.image_url ? (
                      <img src={editing.form.image_url} alt={t("Алдын ала қарау")} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground">
                        <ImagePlus className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => pickFile(e.target.files?.[0])}
                    />
                    <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={() => fileRef.current?.click()}>
                      <ImagePlus className="h-4 w-4" />{t(" Сурет жүктеу ")}</Button>
                    <Input
                      placeholder={t("…немесе сурет сілтемесін қойыңыз")}
                      value={editing.form.image_url.startsWith("data:") ? "" : editing.form.image_url}
                      onChange={(e) => set("image_url", e.target.value)}
                      className="rounded-full"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="p-name">{t("Атауы")}</Label>
                <Input id="p-name" maxLength={120} className="rounded-full" value={editing.form.name} onChange={(e) => set("name", e.target.value)} />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="p-cat">{t("Санаты")}</Label>
                <Input
                  id="p-cat" maxLength={60} className="rounded-full" list="product-cats"
                  value={editing.form.category} onChange={(e) => set("category", e.target.value)}
                />
                <datalist id="product-cats">
                  {cats.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              {admin && <div className="grid gap-1.5">
                <Label htmlFor="p-supplier">{t("Жеткізуші / сатып алу көзі")}</Label>
                <Input id="p-supplier" maxLength={120} className="rounded-full" value={editing.form.supplier_name} onChange={(e) => set("supplier_name", e.target.value)} />
              </div>}

              <div className={`grid gap-3 ${admin ? "grid-cols-2" : ""}`}>
                {admin && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="p-cost">{t("Сатып алу бағасы (₸)")}</Label>
                    <Input id="p-cost" type="number" min={0} step="0.01" className="rounded-full" value={editing.form.cost_price} onChange={(e) => set("cost_price", e.target.value)} />
                  </div>
                )}
                <div className="grid gap-1.5">
                  <Label htmlFor="p-price">{t("Сату бағасы (₸)")}</Label>
                  <Input id="p-price" type="number" min={0} step="0.01" className="rounded-full" value={editing.form.price} onChange={(e) => set("price", e.target.value)} />
                </div>
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="p-stock">{t("Қордағы саны (дана)")}</Label>
                <Input id="p-stock" type="number" min={0} step="1" className="rounded-full" value={editing.form.stock_qty} onChange={(e) => set("stock_qty", e.target.value)} />
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="p-desc">{t("Сипаттама")}</Label>
                <Textarea id="p-desc" rows={3} maxLength={500} className="rounded-2xl" value={editing.form.description} onChange={(e) => set("description", e.target.value)} />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditing(null)}>{t("Бас тарту")}</Button>
            <Button variant="lime" onClick={save}>{t("Сақтау")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Detail({ label, value, strong }: { label: string; value: React.ReactNode; strong?: boolean }) {
  useLanguage();
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={strong ? "text-lg font-bold text-primary" : "break-words font-medium"}>{value}</p>
    </div>
  );
}
