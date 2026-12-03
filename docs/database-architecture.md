# Database Architecture — Aza Market BIS Project

## Scope

This document describes the database structure and application integration for the Products Management and Sales Management workflows. The database is PostgreSQL hosted on Supabase.

The schema is defined by the ordered SQL migrations in `supabase/migrations/`. Apply new schema changes through additional migrations; do not edit an already-applied migration.

## Products Management

The `public.products` table stores the product catalogue and current inventory.

| Column | Purpose |
| --- | --- |
| `product_id` | Primary key identifying a product |
| `name` | Product name |
| `category` | Product category |
| `price` | Selling price |
| `cost_price` | Purchase/cost price |
| `stock_qty` | Current stock quantity |
| `supplier_name` | Supplier or purchase source |
| `platform`, `brand`, `models` | Device compatibility information |
| `sku`, `barcode` | Product identifiers |
| `image_url`, `description` | Optional product details |

The Products interface is implemented in `src/components/crm/ProductWorkspace.tsx`. Product records are loaded and persisted through the database synchronization layer in `src/lib/db-sync.server.ts`.

## Sales Management

Sales are represented by two related tables rather than a standalone `sales` table:

- `public.orders` stores the sale/order header: date, status, employee, payment method, and total amount.
- `public.order_items` stores the individual product lines: order ID, product ID, quantity, and unit price.

This structure supports a sale containing one or more products. `order_items.order_id` references `orders.order_id`; `order_items.product_id` references `products.product_id`.

The Sales interface is implemented in `src/routes/sales.tsx`, and sale operations are handled in `src/lib/crm-actions.ts`.

## Cash register tracking

`public.store_openings` records the cash-register session, including the employee, business date, opening time, and closing time. The Sales page creates an opening record when an employee opens the register. The server-side notification and closing workflow is implemented in `src/lib/push.functions.ts`.

## Main relationships

```text
products (product_id)
   ├── order_items (product_id)
   ├── defects (product_id)
   └── stock_movements (product_id)

orders (order_id)
   └── order_items (order_id)

employees (employee_id)
   ├── employee_accounts (employee_id)
   ├── procurements (employee_id)
   └── store_openings (employee_id)
```

The `employee_accounts.employee_id` relationship is enforced by a foreign key. Some legacy operational tables intentionally have no employee foreign key in the current migrations; consult the migration history before adding constraints to existing production data.

## Supabase integration

- `src/integrations/supabase/client.ts` creates the typed browser Supabase client.
- `src/integrations/supabase/client.server.ts` creates the server-side administrative client.
- `src/integrations/supabase/types.ts` contains the generated TypeScript database types.
- `src/lib/db-sync.server.ts` maps application collections to PostgreSQL tables and implements load, upsert, delete, and one-time import operations.

The synchronization layer maps the application collections `products`, `orders`, `order_items`, and `store_openings` to their corresponding Supabase tables.

## Database change workflow

1. Add a new timestamped SQL file under `supabase/migrations/`.
2. Use additive and repeat-safe statements where practical, such as `CREATE INDEX IF NOT EXISTS`.
3. Apply the migration to the intended Supabase project.
4. Update generated database types if the schema changes.
5. Run the project checks (`npm run lint`, `npm test`, and `npm run build`) before merging.

Never place service-role keys, passwords, or other private credentials in source control. Keep local environment files out of Git and provide only placeholder values in any committed example file.
