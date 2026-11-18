import { describe, it, expect } from "vitest";
import { canRegisterPush, closingTotals } from "./push-logic";
import type { DB, Order } from "./crm-logic";
const opening = { opening_id: "one", employee_id: 1, full_name: "Seller", date: "2026-11-01", time: "09:00:00", opened_at: "2026-11-01T04:00:00Z" };
const order = (id: number, date: string, employee: number, status: Order["status"] = "Paid"): Order => ({ order_id: id, order_date: date, employee_id: employee, status, customer_id: 0, payment_method: "Cash", total_amount: 999999 });
const db: DB = { customers: [], employees: [], products: [], defects: [], orders: [order(1,"2026-11-01",1),order(2,"2026-11-01",2),order(3,"2026-11-02",1),order(4,"2026-11-01",1,"Refunded"),order(5,"2026-10-31",1)], order_items: [10000,20000,30000,40000,50000].map((amount,i)=>({order_item_id:i+1,order_id:i+1,product_id:1,quantity:1,unit_price:amount})) };
describe("cash closing notification rules", () => {
  it("uses only the closing employee's Paid sales for the working date", () => { expect(closingTotals(db, opening, new Date("2026-11-01T15:00:00Z")).daily).toBe(10000); });
  it("uses all employees' Paid sales for the current Almaty calendar month", () => { expect(closingTotals(db, opening, new Date("2026-10-31T20:00:00Z")).monthly).toBe(60000); });
  it("lets admins, executives and sellers register push devices", () => { expect(canRegisterPush("admin")).toBe(true); expect(canRegisterPush("executive")).toBe(true); expect(canRegisterPush("seller")).toBe(true); expect(canRegisterPush("guest")).toBe(false); });
});