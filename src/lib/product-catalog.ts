import type { Product } from "./crm-logic";

/** The 9 main product categories (stored as the Kazakh label). */
export const CATEGORIES = [
  "Чехолдар", "Қорғаныш әйнектер", "Кабельдер", "Зарядтау құрылғылары", "Power Bank",
  "Құлаққаптар", "Ұстағыштар мен тіреуіштер", "Смарт-сағат аксессуарлары", "Қосымша аксессуарлар",
] as const;
export const OTHER_CATEGORY = "Қосымша аксессуарлар";

export type Platform = "iphone" | "android" | "universal" | "other";
export const PLATFORMS: { key: Platform; label: string }[] = [
  { key: "iphone", label: "iPhone" }, { key: "android", label: "Android" },
  { key: "universal", label: "Universal" }, { key: "other", label: "Other" },
];

const iphones = ["13", "13 mini", "13 Pro", "13 Pro Max", "14", "14 Plus", "14 Pro", "14 Pro Max", "15", "15 Plus", "15 Pro", "15 Pro Max", "16", "16 Plus", "16 Pro", "16 Pro Max", "16e", "17", "17 Air", "17 Pro", "17 Pro Max"].map((m) => `iPhone ${m}`);

export const BRANDS: Record<Platform, string[]> = {
  iphone: ["Apple"],
  android: ["Samsung", "Xiaomi", "Redmi", "POCO", "Honor", "Huawei", "Google Pixel", "Other Android"],
  universal: [],
  other: [],
};

export const MODELS: Record<string, string[]> = {
  Apple: iphones,
  Samsung: ["Galaxy S23", "Galaxy S23 Ultra", "Galaxy S24", "Galaxy S24 Ultra", "Galaxy S25", "Galaxy S25 Ultra", "Galaxy A15", "Galaxy A25", "Galaxy A35", "Galaxy A55", "Galaxy A16", "Galaxy A56"],
  Xiaomi: ["Xiaomi 13", "Xiaomi 14", "Xiaomi 14T", "Xiaomi 15"],
  Redmi: ["Redmi Note 12", "Redmi Note 13", "Redmi Note 13 Pro", "Redmi Note 14", "Redmi Note 14 Pro", "Redmi 13", "Redmi 14C"],
  POCO: ["POCO X6", "POCO X6 Pro", "POCO X7", "POCO F6", "POCO M6"],
  Honor: ["Honor 90", "Honor 200", "Honor X8b", "Honor X9b"],
  Huawei: ["Huawei P60", "Huawei Nova 12", "Huawei Nova 13"],
  "Google Pixel": ["Pixel 8", "Pixel 8 Pro", "Pixel 9", "Pixel 9 Pro"],
};

export const normCategory = (c: string | undefined) => (CATEGORIES as readonly string[]).includes(c ?? "") ? (c as string) : OTHER_CATEGORY;
export const platformOf = (p: Product): Platform => (["iphone", "android", "universal", "other"].includes(p.platform ?? "") ? p.platform as Platform : "universal");

export type ProductFilter = {
  q: string; category: string; platform: string; brand: string; model: string; stock: string;
  minPrice: string; maxPrice: string; sort: string; lowThreshold: number; sold?: Record<number, number>;
};

export function compatLabel(p: Product): string {
  const pl = platformOf(p);
  if (pl === "universal") return "Universal";
  const models = p.models ?? [];
  if (models.length) return models.length > 2 ? `${models.slice(0, 2).join(", ")} +${models.length - 2}` : models.join(", ");
  return p.brand || PLATFORMS.find((x) => x.key === pl)!.label;
}

export function filterProducts(list: Product[], f: ProductFilter): Product[] {
  const needle = f.q.trim().toLowerCase();
  const min = f.minPrice === "" ? -Infinity : Number(f.minPrice);
  const max = f.maxPrice === "" ? Infinity : Number(f.maxPrice);
  const out = list.filter((p) => {
    const pl = platformOf(p);
    if (needle && !`${p.name} ${(p.models ?? []).join(" ")} ${p.brand ?? ""} ${p.sku ?? ""} ${p.barcode ?? ""}`.toLowerCase().includes(needle)) return false;
    if (f.category !== "all" && normCategory(p.category) !== f.category) return false;
    if (f.platform !== "all" && pl !== f.platform) return false;
    // Universal products stay visible regardless of brand/model selection.
    if (pl !== "universal") {
      if (f.brand !== "all" && p.brand !== f.brand) return false;
      if (f.model !== "all" && !(p.models ?? []).includes(f.model)) return false;
    }
    if (f.stock === "in" && p.stock_qty <= 0) return false;
    if (f.stock === "low" && !(p.stock_qty > 0 && p.stock_qty < f.lowThreshold)) return false;
    if (f.stock === "out" && p.stock_qty > 0) return false;
    if (p.price < min || p.price > max) return false;
    return true;
  });
  const sold = f.sold ?? {};
  const by: Record<string, (a: Product, b: Product) => number> = {
    name: (a, b) => a.name.localeCompare(b.name),
    asc: (a, b) => a.price - b.price,
    desc: (a, b) => b.price - a.price,
    sold: (a, b) => (sold[b.product_id] ?? 0) - (sold[a.product_id] ?? 0),
    stock: (a, b) => b.stock_qty - a.stock_qty,
  };
  return by[f.sort] ? [...out].sort(by[f.sort]) : out;
}
