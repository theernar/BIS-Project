import { t } from "./i18n-core";
import { nextId, type DB } from "./crm-logic";

export type ProcurementLine = { line_id: number; product_id: number; name: string; image_url: string; quantity: number; received: number };
export type ProcurementGroup = { procurement_id: number; created_at: string; employee_id: number; lines: ProcurementLine[] };
export type StockMovement = { movement_id: number; procurement_id: number; line_id: number; product_id: number; previous_received: number; received: number; delta: number; stock_before: number; stock_after: number; employee_id: number; created_at: string };
export type ProcurementDraft = { product_id?: number; name?: string; image_url?: string; quantity: number };
export type DeliveryStatus = "pending" | "partial" | "delivered";
export const DELIVERY_LABEL: Record<DeliveryStatus, string> = { pending: "Күтілуде", partial: "Ішінара жеткізілді", delivered: "Толық жеткізілді" };

export function procurementSummary(group: ProcurementGroup) {
  const units = group.lines.reduce((sum, line) => sum + line.quantity, 0);
  const received = group.lines.reduce((sum, line) => sum + line.received, 0);
  const status: DeliveryStatus = received === 0 ? "pending" : received === units ? "delivered" : "partial";
  return { products: group.lines.length, units, received, status, progress: units ? Math.round(received / units * 100) : 0 };
}

/** Creation and receipt are separate; creating a group never increases stock. */
export function createProcurement(db: DB, drafts: ProcurementDraft[], employeeId: number, createdAt: string): { db: DB; procurement_id: number } | { error: string } {
  if (!db.employees.some((e) => e.employee_id === employeeId)) return { error: t("Қызметкер табылмады") };
  if (!drafts.length) return { error: t("Кемінде бір тауар қосыңыз") };
  let products = [...db.products];
  const lines: ProcurementLine[] = [];
  for (const draft of drafts) {
    if (!Number.isSafeInteger(draft.quantity) || draft.quantity <= 0) return { error: t("Тапсырыс саны оң бүтін сан болуы керек") };
    let product = products.find((p) => p.product_id === draft.product_id);
    if (draft.product_id !== undefined && !product) return { error: t("Каталогтағы тауар табылмады") };
    if (!product) {
      const name = draft.name?.trim();
      const image = draft.image_url?.trim();
      if (!name || !image) return { error: t("Жаңа тауардың нақты моделін және суретін енгізіңіз") };
      if (!/^https?:\/\//i.test(image) && !/^data:image\/(png|jpeg|webp|gif);base64,/i.test(image)) return { error: t("Жарамды сурет жүктеңіз немесе сурет сілтемесін енгізіңіз") };
      if (products.some((p) => p.name.trim().toLowerCase() === name.toLowerCase())) return { error: t("Бұл модель каталогта бар — каталогтан таңдаңыз") };
      product = { product_id: nextId(products, "product_id"), name, image_url: image, stock_qty: 0, category: "", supplier_name: "", price: 0, cost_price: 0, description: "" };
      products.push(product);
    }
    if (lines.some((l) => l.product_id === product.product_id)) return { error: t("Бір тауарды екі рет қоспай, оның санын өзгертіңіз") };
    lines.push({ line_id: lines.length + 1, product_id: product.product_id, name: product.name, image_url: product.image_url, quantity: draft.quantity, received: 0 });
  }
  const groups = db.procurements ?? [];
  const procurement_id = nextId(groups, "procurement_id");
  return { db: { ...db, products, procurements: [...groups, { procurement_id, created_at: createdAt, employee_id: employeeId, lines }] }, procurement_id };
}

/** A cumulative received total is idempotent; corrections apply only the delta. */
export function receiveProcurement(db: DB, groupId: number, lineId: number, received: number, employeeId: number, createdAt: string): { db: DB } | { error: string } {
  if (!db.employees.some((e) => e.employee_id === employeeId)) return { error: t("Қызметкер табылмады") };
  const group = db.procurements?.find((g) => g.procurement_id === groupId);
  const line = group?.lines.find((l) => l.line_id === lineId);
  if (!group || !line) return { error: t("Тапсырыс тауары табылмады") };
  if (!Number.isSafeInteger(received) || received < 0 || received > line.quantity) return { error: `${t("Алынған саны 0 мен ")}${line.quantity}${t(" аралығындағы бүтін сан болуы керек")}` };
  const product = db.products.find((p) => p.product_id === line.product_id);
  if (!product) return { error: t("Қоймадағы тауар табылмады") };
  const delta = received - line.received;
  if (delta === 0) return { db };
  const stock = product.stock_qty + delta;
  if (!Number.isSafeInteger(stock) || stock < 0) return { error: t("Түзетуге қор жеткіліксіз: жеткізілген тауардың бір бөлігі сатылған немесе есептен шығарылған") };
  const movements = db.stock_movements ?? [];
  return { db: {
    ...db,
    products: db.products.map((p) => p.product_id === product.product_id ? { ...p, stock_qty: stock } : p),
    procurements: (db.procurements ?? []).map((g) => g.procurement_id === groupId ? { ...g, lines: g.lines.map((l) => l.line_id === lineId ? { ...l, received } : l) } : g),
    stock_movements: [...movements, { movement_id: nextId(movements, "movement_id"), procurement_id: groupId, line_id: lineId, product_id: product.product_id, previous_received: line.received, received, delta, stock_before: product.stock_qty, stock_after: stock, employee_id: employeeId, created_at: createdAt }],
  } };
}