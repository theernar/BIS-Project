ALTER TYPE public.payment_method ADD VALUE IF NOT EXISTS 'Halyk';
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_customer_id_fkey, DROP CONSTRAINT IF EXISTS orders_employee_id_fkey;
ALTER TABLE public.orders ALTER COLUMN customer_id DROP NOT NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS seller_name text;
ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS order_items_order_id_fkey, DROP CONSTRAINT IF EXISTS order_items_product_id_fkey;
ALTER TABLE public.defects DROP CONSTRAINT IF EXISTS defects_employee_id_fkey, DROP CONSTRAINT IF EXISTS defects_product_id_fkey;
ALTER TABLE public.employees DROP CONSTRAINT IF EXISTS employees_email_key, DROP CONSTRAINT IF EXISTS employees_seller_code_key;
ALTER TABLE public.customers DROP CONSTRAINT IF EXISTS customers_email_key;

CREATE TABLE public.expenses (expense_id integer PRIMARY KEY, title text NOT NULL, description text NOT NULL DEFAULT '', category text NOT NULL, amount numeric(14,2) NOT NULL, expense_date date NOT NULL);
CREATE TABLE public.store_openings (opening_id text PRIMARY KEY, employee_id integer NOT NULL, full_name text NOT NULL, date date NOT NULL, time text NOT NULL, opened_at timestamptz NOT NULL, close_time text, closed_at timestamptz);
CREATE TABLE public.procurements (procurement_id integer PRIMARY KEY, created_at timestamptz NOT NULL, employee_id integer NOT NULL, lines jsonb NOT NULL DEFAULT '[]'::jsonb);
CREATE TABLE public.stock_movements (movement_id integer PRIMARY KEY, procurement_id integer NOT NULL, line_id integer NOT NULL, product_id integer NOT NULL, previous_received integer NOT NULL, received integer NOT NULL, delta integer NOT NULL, stock_before integer NOT NULL, stock_after integer NOT NULL, employee_id integer NOT NULL, created_at timestamptz NOT NULL);
CREATE TABLE public.app_meta (key text PRIMARY KEY, value text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());

GRANT ALL ON public.expenses, public.store_openings, public.procurements, public.stock_movements, public.app_meta TO service_role;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_openings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.procurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_meta ENABLE ROW LEVEL SECURITY;