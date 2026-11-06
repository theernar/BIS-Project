CREATE TYPE public.order_status AS ENUM ('New','Processing','Paid','Cancelled','Refunded');
CREATE TYPE public.payment_method AS ENUM ('Cash','Card','Bank Transfer','Kaspi');

CREATE TABLE public.customers (customer_id SERIAL PRIMARY KEY, company_name VARCHAR(150) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE, city VARCHAR(80) NOT NULL);
CREATE TABLE public.employees (employee_id SERIAL PRIMARY KEY, full_name VARCHAR(150) NOT NULL, position VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE, seller_code VARCHAR(32) UNIQUE);
CREATE TABLE public.products (product_id SERIAL PRIMARY KEY, name VARCHAR(150) NOT NULL, category VARCHAR(80) NOT NULL, price NUMERIC(12,2) NOT NULL CHECK (price >= 0), cost_price NUMERIC(12,2) NOT NULL CHECK (cost_price >= 0), stock_qty INTEGER NOT NULL CHECK (stock_qty >= 0), supplier_name VARCHAR(150), image_url TEXT, description TEXT);
CREATE TABLE public.orders (order_id SERIAL PRIMARY KEY, order_date DATE NOT NULL DEFAULT CURRENT_DATE, status public.order_status NOT NULL DEFAULT 'New', customer_id INTEGER NOT NULL REFERENCES public.customers(customer_id), employee_id INTEGER NOT NULL REFERENCES public.employees(employee_id), payment_method public.payment_method, total_amount NUMERIC(14,2) NOT NULL DEFAULT 0);
CREATE TABLE public.order_items (order_item_id SERIAL PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES public.orders(order_id) ON DELETE CASCADE, product_id INTEGER NOT NULL REFERENCES public.products(product_id), quantity INTEGER NOT NULL CHECK (quantity > 0), unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0));
CREATE TABLE public.defects (defect_id SERIAL PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES public.products(product_id), quantity INTEGER NOT NULL CHECK (quantity > 0), reason TEXT NOT NULL, cost_price NUMERIC(12,2) NOT NULL, employee_id INTEGER NOT NULL REFERENCES public.employees(employee_id), reported_date DATE NOT NULL DEFAULT CURRENT_DATE);

GRANT ALL ON public.customers, public.employees, public.products, public.orders, public.order_items, public.defects TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.defects ENABLE ROW LEVEL SECURITY;

INSERT INTO public.customers VALUES (1,'Nomad Logistics','hello@nomadlog.kz','Almaty'),(2,'Steppe Foods LLP','orders@steppefoods.kz','Astana'),(3,'Caspian Build','info@caspianbuild.kz','Aktau'),(4,'Altyn Retail','buy@altynretail.kz','Shymkent'),(5,'Syr Darya Agro','contact@syragro.kz','Kyzylorda');
INSERT INTO public.employees VALUES (1,'Aigerim Sadykova','Sales Manager','aigerim@company.kz','24B032169'),(2,'Daniyar Omarov','Account Executive','daniyar@company.kz',NULL),(3,'Madina Akhmetova','Warehouse Lead','madina@company.kz',NULL),(4,'Yerlan Bekov','Sales Representative','yerlan@company.kz',NULL);
INSERT INTO public.products (product_id,name,category,price,cost_price,stock_qty,supplier_name,description) VALUES
 (1,'Office Chair Pro','Furniture',94500,62000,42,'Almaty Furniture Wholesale','Ergonomic office chair with mesh back and lumbar support.'),
 (2,'Standing Desk','Furniture',210000,148000,8,'Almaty Furniture Wholesale','Electric height-adjustable standing desk, 140 x 70 cm.'),
 (3,'Laptop 14"','Electronics',575000,460000,15,'TechDistrib KZ','14-inch laptop, 16 GB RAM, 512 GB SSD.'),
 (4,'Wireless Mouse','Electronics',14500,8200,120,'TechDistrib KZ','Compact wireless mouse with silent clicks.'),
 (5,'A4 Paper (box)','Supplies',12000,8400,5,'OfficeSnab Astana','Box of 5 reams of A4 paper, 80 g/m2.'),
 (6,'Monitor 27"','Electronics',155000,112000,22,'TechDistrib KZ','27-inch Full HD monitor, adjustable stand.');
INSERT INTO public.orders VALUES (1,'2026-10-20','Paid',1,1,'Kaspi',1090000),(2,'2026-10-24','Processing',2,2,NULL,2190000),(3,'2026-10-27','New',3,1,NULL,420000),(4,'2026-10-28','Cancelled',4,4,NULL,48000),(5,'2026-10-29','New',5,2,NULL,835000);
INSERT INTO public.order_items VALUES (1,1,1,10,94500),(2,1,4,10,14500),(3,2,3,3,575000),(4,2,6,3,155000),(5,3,2,2,210000),(6,4,5,4,12000),(7,5,4,25,14500),(8,5,1,5,94500);

SELECT setval('public.customers_customer_id_seq',5);
SELECT setval('public.employees_employee_id_seq',4);
SELECT setval('public.products_product_id_seq',6);
SELECT setval('public.orders_order_id_seq',5);
SELECT setval('public.order_items_order_item_id_seq',8);