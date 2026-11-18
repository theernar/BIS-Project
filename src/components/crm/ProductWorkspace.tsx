import { t, useLanguage } from "@/lib/i18n";
import { useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, AlertTriangle, BatteryCharging, Cable, Gem, Headphones, ImagePlus, LayoutGrid, PackageX, Pencil, Plug, Plus, Search, Shield, Smartphone, Trash2, Watch, Wrench, X } from "lucide-react";
import { BRANDS, CATEGORIES, MODELS, PLATFORMS, compatLabel, filterProducts, normCategory, platformOf, type Platform } from "@/lib/product-catalog";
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
  platform: Platform;
  brand: string;
  models: string[];
  sku: string;
  barcode: string;
};

const CAT_ICON = [Smartphone, Shield, Cable, Plug, BatteryCharging, Headphones, Wrench, Watch, Gem];

const emptyForm: Form = { name: "", category: "", supplier_name: "", cost_price: "", price: "", stock_qty: "", image_url: "", description: "", platform: "universal", brand: "", models: [], sku: "", barcode: "" };

const toForm = (p: Product): Form => ({
  name: p.name,
  category: normCategory(p.category),
  supplier_name: p.supplier_name,
  cost_price: String(p.cost_price || ""),
  price: String(p.price),
  stock_qty: String(p.stock_qty),
  image_url: p.image_url,
  description: p.description,
  platform: platformOf(p),
  brand: p.brand ?? "",
  models: p.models ?? [],
  sku: p.sku ?? "",
  barcode: p.barcode ?? "",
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
  const [platform, setPlatform] = useState("all");
  const [brand, setBrand] = useState("all");
  const [model, setModel] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [editing, setEditing] = useState<{ id?: number; form: Form } | null>(null);
  const viewing = db.products.find((p) => String(p.product_id) === productId);
  const fileRef = useRef<HTMLInputElement>(null);

  const low = db.products.filter(isLowStock);
  const sold = useMemo(() => {
    const paid = new Set(db.orders.filter((o) => o.status === "Paid").map((o) => o.order_id));
    const m: Record<number, number> = {};
    for (const i of db.order_items) if (paid.has(i.order_id)) m[i.product_id] = (m[i.product_id] ?? 0) + i.quantity;
    return m;
  }, [db.orders, db.order_items]);
  const brands = platform === "all" ? [...BRANDS.iphone, ...BRANDS.android] : BRANDS[platform as Platform] ?? [];
  const models = brand !== "all" ? MODELS[brand] ?? [] : [];
  const visible = useMemo(() => filterProducts(db.products, { q, category: cat, platform, brand, model, stock, minPrice, maxPrice, sort, lowThreshold: LOW_STOCK_THRESHOLD, sold }), [db.products, q, cat, platform, brand, model, stock, minPrice, maxPrice, sort, sold]);
  const catCount = (c: string) => db.products.filter((p) => normCategory(p.category) === c).length;
  const filtered = q || cat !== "all" || platform !== "all" || stock !== "all" || minPrice || maxPrice || sort !== "default";
  const clear = () => { setQ(""); setCat("all"); setPlatform("all"); setBrand("all"); setModel("all"); setStock("all"); setMinPrice(""); setMaxPrice(""); setSort("default"); };
  const chip = (on: boolean) => `inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"}`;

  const set = (k: Exclude<keyof Form, "models" | "platform">, v: string) => setEditing((e) => (e ? { ...e, form: { ...e.form, [k]: v } } : e));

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
    const universal = f.platform === "universal";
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
      platform: f.platform,
      brand: universal ? "" : f.brand,
      models: universal ? [] : f.models,
      sku: f.sku.trim(),
      barcode: f.barcode.trim(),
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

      {/* search */}
      <div className="relative mb-5">
        <Search className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Атауы, моделі, бренді, SKU немесе штрихкод бойынша іздеу…")} className="h-14 rounded-full border-border bg-card pl-14 pr-12 text-base shadow-soft" />
        {q && <button type="button" aria-label={t("Сүзгілерді тазалау")} onClick={() => setQ("")} className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>}
      </div>

      {/* categories */}
      <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-10">
        <button type="button" onClick={() => setCat("all")} className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all ${cat === "all" ? "border-primary bg-primary text-primary-foreground shadow-soft" : "border-border bg-card hover:-translate-y-0.5 hover:shadow-soft"}`}>
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${cat === "all" ? "bg-accent text-accent-foreground" : "bg-muted"}`}><LayoutGrid className="h-4 w-4" /></span>
          <span className="min-w-0"><span className="block truncate text-sm font-semibold">{t("Барлығы")}</span><span className="text-xs opacity-70">{db.products.length}</span></span>
        </button>
        {CATEGORIES.map((c, i) => { const Icon = CAT_ICON[i] ?? Gem; const on = cat === c; return (
          <button key={c} type="button" onClick={() => setCat(on ? "all" : c)} title={t(c)} className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all ${on ? "border-primary bg-primary text-primary-foreground shadow-soft" : "border-border bg-card hover:-translate-y-0.5 hover:shadow-soft"}`}>
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${on ? "bg-accent text-accent-foreground" : "bg-muted"}`}><Icon className="h-4 w-4" /></span>
            <span className="min-w-0"><span className="block truncate text-sm font-semibold">{t(c)}</span><span className="text-xs opacity-70">{catCount(c)}</span></span>
          </button>); })}
      </div>

      {/* platform */}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {[{ key: "all", label: "Барлығы" }, ...PLATFORMS].map((p) => (
          <button key={p.key} type="button" className={chip(platform === p.key)} onClick={() => { setPlatform(p.key); setBrand("all"); setModel("all"); }}>{t(p.label)}</button>
        ))}
      </div>

      {/* filters */}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Select value={brand} onValueChange={(v) => { setBrand(v); setModel("all"); }} disabled={!brands.length}>
          <SelectTrigger aria-label={t("Бренд")}><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">{t("Барлық брендтер")}</SelectItem>{brands.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={model} onValueChange={setModel} disabled={!models.length}>
          <SelectTrigger aria-label={t("Үйлесімді модельдер")}><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">{t("Барлық модельдер")}</SelectItem>{models.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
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
        <Input type="number" min={0} inputMode="numeric" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder={t("Бағасы, бастап")} className="h-10 rounded-xl bg-card" />
        <Input type="number" min={0} inputMode="numeric" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder={t("Баға, дейін")} className="h-10 rounded-xl bg-card" />
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger aria-label={t("Сұрыптау")}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="default">{t("Әдепкі рет")}</SelectItem>
            <SelectItem value="name">{t("Атауы А–Я")}</SelectItem>
            <SelectItem value="asc">{t("Баға: арзаннан қымбатқа")}</SelectItem>
            <SelectItem value="desc">{t("Баға: қымбаттан арзанға")}</SelectItem>
            <SelectItem value="sold">{t("Көп сатылған")}</SelectItem>
            <SelectItem value="stock">{t("Қоры көп")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="mb-4 flex items-center justify-between text-sm text-muted-foreground">
        <span><b className="text-foreground">{visible.length}</b> {t("Тауар табылды")}</span>
        {filtered && <Button variant="ghost" size="sm" className="rounded-full" onClick={clear}><X className="h-4 w-4" />{t("Сүзгілерді тазалау")}</Button>}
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
                <p className="truncate text-xs text-muted-foreground">{t(normCategory(p.category))}</p>
                <p className="flex items-center gap-1 truncate text-xs font-medium"><Smartphone className="h-3 w-3 shrink-0 text-muted-foreground" />{compatLabel(p)}</p>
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
                <section className="space-y-5 border-b border-border pb-6"><h2 className="text-lg font-bold">{t("Тауар мәліметтері")}</h2><Detail label={t("Түпнұсқа атауы")} value={viewing.name} /><Detail label={t("Санат")} value={t(normCategory(viewing.category))} /><Detail label={t("Үйлесімділігі")} value={(viewing.models ?? []).length ? (viewing.models ?? []).join(", ") : compatLabel(viewing)} />{(viewing.sku || viewing.barcode) && <Detail label={`SKU / ${t("Штрихкод")}`} value={[viewing.sku, viewing.barcode].filter(Boolean).join(" · ")} />}{admin && <Detail label={t("Сатып алу көзі")} value={viewing.supplier_name || t("Көрсетілмеген")} />}</section>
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
                <Select value={editing.form.category} onValueChange={(v) => set("category", v)}>
                  <SelectTrigger id="p-cat"><SelectValue placeholder={t("Санаты")} /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{t(c)}</SelectItem>)}</SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label>{t("Платформа")}</Label>
                  <Select value={editing.form.platform} onValueChange={(v) => setEditing((e) => e && { ...e, form: { ...e.form, platform: v as Platform, brand: v === "iphone" ? "Apple" : "", models: [] } })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{PLATFORMS.map((p) => <SelectItem key={p.key} value={p.key}>{p.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label>{t("Бренд")}</Label>
                  {editing.form.platform === "other"
                    ? <Input className="rounded-full" maxLength={40} value={editing.form.brand} onChange={(e) => set("brand", e.target.value)} />
                    : <Select value={editing.form.brand || "none"} disabled={editing.form.platform === "universal"} onValueChange={(v) => setEditing((e) => e && { ...e, form: { ...e.form, brand: v === "none" ? "" : v, models: [] } })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="none">—</SelectItem>{BRANDS[editing.form.platform].map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
                      </Select>}
                </div>
              </div>

              {editing.form.platform !== "universal" && (MODELS[editing.form.brand] ?? []).length > 0 && (
                <div className="grid gap-1.5">
                  <Label>{t("Үйлесімді модельдер")}</Label>
                  <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto rounded-2xl border border-border p-2">
                    {(MODELS[editing.form.brand] ?? []).map((m) => { const on = editing.form.models.includes(m); return (
                      <button key={m} type="button" className={`rounded-full border px-3 py-1 text-xs font-medium ${on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`}
                        onClick={() => setEditing((e) => e && { ...e, form: { ...e.form, models: on ? e.form.models.filter((x) => x !== m) : [...e.form.models, m] } })}>{m}</button>); })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5"><Label htmlFor="p-sku">SKU</Label><Input id="p-sku" maxLength={60} className="rounded-full" value={editing.form.sku} onChange={(e) => set("sku", e.target.value)} /></div>
                <div className="grid gap-1.5"><Label htmlFor="p-bar">{t("Штрихкод")}</Label><Input id="p-bar" maxLength={60} className="rounded-full" value={editing.form.barcode} onChange={(e) => set("barcode", e.target.value)} /></div>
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
