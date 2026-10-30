import { withTotals, type DB } from "./crm-logic";

export const seed: DB = withTotals({
  customers: [
    { customer_id: 1, company_name: "Nomad Logistics", email: "hello@nomadlog.kz", city: "Almaty" },
    { customer_id: 2, company_name: "Steppe Foods LLP", email: "orders@steppefoods.kz", city: "Astana" },
    { customer_id: 3, company_name: "Caspian Build", email: "info@caspianbuild.kz", city: "Aktau" },
    { customer_id: 4, company_name: "Altyn Retail", email: "buy@altynretail.kz", city: "Shymkent" },
    { customer_id: 5, company_name: "Syr Darya Agro", email: "contact@syragro.kz", city: "Kyzylorda" },
  ],
  employees: [
    { employee_id: 1, full_name: "Aigerim Sadykova", position: "Sales Manager", email: "aigerim@company.kz" },
    { employee_id: 2, full_name: "Daniyar Omarov", position: "Account Executive", email: "daniyar@company.kz" },
    { employee_id: 3, full_name: "Madina Akhmetova", position: "Warehouse Lead", email: "madina@company.kz" },
    { employee_id: 4, full_name: "Yerlan Bekov", position: "Sales Representative", email: "yerlan@company.kz" },
  ],
  products: [
    { product_id: 1, name: "Office Chair Pro", category: "Furniture", price: 94500, stock_qty: 42 },
    { product_id: 2, name: "Standing Desk", category: "Furniture", price: 210000, stock_qty: 8 },
    { product_id: 3, name: "Laptop 14\"", category: "Electronics", price: 575000, stock_qty: 15 },
    { product_id: 4, name: "Wireless Mouse", category: "Electronics", price: 14500, stock_qty: 120 },
    { product_id: 5, name: "A4 Paper (box)", category: "Supplies", price: 12000, stock_qty: 5 },
    { product_id: 6, name: "Monitor 27\"", category: "Electronics", price: 155000, stock_qty: 22 },
  ],
  orders: [
    { order_id: 1, order_date: "2026-10-20", status: "Paid", customer_id: 1, employee_id: 1, payment_method: "Kaspi", total_amount: 0 },
    { order_id: 2, order_date: "2026-10-24", status: "Processing", customer_id: 2, employee_id: 2, payment_method: null, total_amount: 0 },
    { order_id: 3, order_date: "2026-10-27", status: "New", customer_id: 3, employee_id: 1, payment_method: null, total_amount: 0 },
    { order_id: 4, order_date: "2026-10-28", status: "Cancelled", customer_id: 4, employee_id: 4, payment_method: null, total_amount: 0 },
    { order_id: 5, order_date: "2026-10-29", status: "New", customer_id: 5, employee_id: 2, payment_method: null, total_amount: 0 },
  ],
  order_items: [
    { order_item_id: 1, order_id: 1, product_id: 1, quantity: 10, unit_price: 94500 },
    { order_item_id: 2, order_id: 1, product_id: 4, quantity: 10, unit_price: 14500 },
    { order_item_id: 3, order_id: 2, product_id: 3, quantity: 3, unit_price: 575000 },
    { order_item_id: 4, order_id: 2, product_id: 6, quantity: 3, unit_price: 155000 },
    { order_item_id: 5, order_id: 3, product_id: 2, quantity: 2, unit_price: 210000 },
    { order_item_id: 6, order_id: 4, product_id: 5, quantity: 4, unit_price: 12000 },
    { order_item_id: 7, order_id: 5, product_id: 4, quantity: 25, unit_price: 14500 },
    { order_item_id: 8, order_id: 5, product_id: 1, quantity: 5, unit_price: 94500 },
  ],
});
