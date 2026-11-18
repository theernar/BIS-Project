import { describe, expect, it } from "vitest";
import { filterProducts, normCategory, CATEGORIES } from "./product-catalog";
import type { Product } from "./crm-logic";
const base = { image_url: "", supplier_name: "", cost_price: 0, description: "" };
const P: Product[] = [
  { ...base, product_id: 1, name: "Case", category: "Чехолдар", price: 3000, stock_qty: 20, platform: "iphone", brand: "Apple", models: ["iPhone 15", "iPhone 15 Pro"], sku: "C-15" },
  { ...base, product_id: 2, name: "Cable", category: "Кабельдер", price: 1500, stock_qty: 0, platform: "universal", brand: "", models: [], barcode: "4870001" },
  { ...base, product_id: 3, name: "Glass", category: "Electronics", price: 2000, stock_qty: 5, platform: "android", brand: "Samsung", models: ["Galaxy S24"] },
];
const f = { q: "", category: "all", platform: "all", brand: "all", model: "all", stock: "all", minPrice: "", maxPrice: "", sort: "default", lowThreshold: 10 };
describe("product catalog", () => {
  it("has exactly 9 categories", () => expect(CATEGORIES.length).toBe(9));
  it("remaps unknown categories to other accessories", () => expect(normCategory("Electronics")).toBe("Қосымша аксессуарлар"));
  it("model filter keeps universal products", () => expect(filterProducts(P, { ...f, model: "iPhone 15" }).map((p) => p.product_id)).toEqual([1, 2]));
  it("platform filter is separate from category", () => expect(filterProducts(P, { ...f, platform: "android" }).map((p) => p.product_id)).toEqual([3]));
  it("searches by model, SKU and barcode", () => {
    expect(filterProducts(P, { ...f, q: "s24" }).map((p) => p.product_id)).toEqual([3]);
    expect(filterProducts(P, { ...f, q: "c-15" }).map((p) => p.product_id)).toEqual([1]);
    expect(filterProducts(P, { ...f, q: "4870001" }).map((p) => p.product_id)).toEqual([2]);
  });
  it("filters by stock status and price range", () => {
    expect(filterProducts(P, { ...f, stock: "low" }).map((p) => p.product_id)).toEqual([3]);
    expect(filterProducts(P, { ...f, minPrice: "1800", maxPrice: "2500" }).map((p) => p.product_id)).toEqual([3]);
  });
});
