-- Demo data for Aza Market.
-- Safe to run more than once: existing demo rows are updated by primary key.

BEGIN;

INSERT INTO public.customers (customer_id, company_name, email, city) VALUES
  (101, 'Aldar Electronics', 'aldar@example.kz', 'Almaty'),
  (102, 'Nurai Telecom', 'nurai@example.kz', 'Astana'),
  (9003, 'Komek Retail', 'komek@example.kz', 'Shymkent')
ON CONFLICT (customer_id) DO UPDATE SET
  company_name = EXCLUDED.company_name,
  email = EXCLUDED.email,
  city = EXCLUDED.city;

INSERT INTO public.employees (employee_id, full_name, position, email, seller_code) VALUES
  (101, 'Айгерім Садыкова', 'Менеджер', 'aigerim.demo@example.kz', 'DEMO-A01'),
  (102, 'Данияр Омаров', 'Сатушы', 'daniyar.demo@example.kz', 'DEMO-S02')
ON CONFLICT (employee_id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  position = EXCLUDED.position,
  email = EXCLUDED.email,
  seller_code = EXCLUDED.seller_code;

INSERT INTO public.products (
  product_id, name, category, price, cost_price, stock_qty, supplier_name,
  description, platform, brand, models, sku, barcode
) VALUES
  (101, 'iPhone 15 Silicon Case', 'Чехолдар', 7900, 4200, 28, 'KZ Mobile Supply',
   'Мягкий силиконовый чехол для iPhone 15.', 'iPhone', 'Aza', ARRAY['iPhone 15'], 'AZ-IPH15-CASE', '860000101001'),
  (102, 'Samsung 25W Charger', 'Зарядтау құрылғылары', 12900, 7600, 16, 'Tech KZ',
   'Быстрая зарядка 25 Вт с кабелем USB-C.', 'Samsung', 'Samsung', ARRAY['Galaxy S24', 'Galaxy S23'], 'AZ-SM25-CH', '860000102002'),
  (9003, 'Power Bank 20000 mAh', 'Power Bank', 24900, 16800, 9, 'Smart Distribution',
   'Портативный аккумулятор на 20000 мА·ч.', 'Universal', 'Baseus', ARRAY[]::text[], 'AZ-PB20', '860000103003'),
  (9004, 'Tempered Glass 3D', 'Қорғаныш әйнектер', 5900, 2800, 42, 'KZ Mobile Supply',
   'Закаленное защитное стекло с усиленными краями.', 'Universal', 'Aza', ARRAY[]::text[], 'AZ-GLASS-3D', '860000104004'),
  (9005, 'USB-C to Lightning Cable', 'Кабельдер', 8900, 4900, 24, 'Cable House',
   'Кабель USB-C — Lightning длиной 1 метр.', 'Universal', 'Aza', ARRAY[]::text[], 'AZ-C2L-1M', '860000105005')
ON CONFLICT (product_id) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  price = EXCLUDED.price,
  cost_price = EXCLUDED.cost_price,
  stock_qty = EXCLUDED.stock_qty,
  supplier_name = EXCLUDED.supplier_name,
  description = EXCLUDED.description,
  platform = EXCLUDED.platform,
  brand = EXCLUDED.brand,
  models = EXCLUDED.models,
  sku = EXCLUDED.sku,
  barcode = EXCLUDED.barcode;

INSERT INTO public.orders (
  order_id, order_date, status, customer_id, employee_id, payment_method,
  total_amount, seller_name
) VALUES
  (101, CURRENT_DATE, 'Paid', 101, 101, 'Kaspi', 23700, 'Айгерім Садыкова'),
  (102, CURRENT_DATE, 'Processing', 102, 102, NULL, 12900, 'Данияр Омаров'),
  (103, CURRENT_DATE - 1, 'Paid', 103, 102, 'Halyk', 49800, 'Данияр Омаров')
ON CONFLICT (order_id) DO UPDATE SET
  order_date = EXCLUDED.order_date,
  status = EXCLUDED.status,
  customer_id = EXCLUDED.customer_id,
  employee_id = EXCLUDED.employee_id,
  payment_method = EXCLUDED.payment_method,
  total_amount = EXCLUDED.total_amount,
  seller_name = EXCLUDED.seller_name;

INSERT INTO public.order_items (order_item_id, order_id, product_id, quantity, unit_price) VALUES
  (101, 101, 101, 3, 7900),
  (102, 102, 102, 1, 12900),
  (103, 103, 103, 2, 24900)
ON CONFLICT (order_item_id) DO UPDATE SET
  order_id = EXCLUDED.order_id,
  product_id = EXCLUDED.product_id,
  quantity = EXCLUDED.quantity,
  unit_price = EXCLUDED.unit_price;

INSERT INTO public.expenses (
  expense_id, title, description, category, amount, expense_date
) VALUES
  -- Spread over the current month, never later than today.
  (101, 'Аренда витрины', 'Демо-расход за текущий период', 'Жалдау', 120000, CURRENT_DATE),
  (102, 'Упаковка', 'Пакеты и коробки', 'Шаруашылық', 18500, CURRENT_DATE - 1),
  (9003, 'Аренда склада', 'Подсобное помещение', 'Жалдау', 45000, date_trunc('month', CURRENT_DATE)::date),
  (9004, 'Электричество', 'Счёт за месяц', 'Коммуналдық', 14200, LEAST(date_trunc('month', CURRENT_DATE)::date + 2, CURRENT_DATE)),
  (9005, 'Интернет и связь', 'Тариф магазина', 'Коммуналдық', 9900, LEAST(date_trunc('month', CURRENT_DATE)::date + 2, CURRENT_DATE)),
  (9006, 'Вода и уборка', 'Вывоз мусора, вода', 'Коммуналдық', 6500, LEAST(date_trunc('month', CURRENT_DATE)::date + 4, CURRENT_DATE)),
  (9007, 'Аванс продавцу', 'Аванс за первую половину месяца', 'Жалақы', 60000, LEAST(date_trunc('month', CURRENT_DATE)::date + 14, CURRENT_DATE)),
  (9008, 'Закуп чехлов', 'Партия чехлов у поставщика', 'Тауар сатып алу', 85000, LEAST(date_trunc('month', CURRENT_DATE)::date + 5, CURRENT_DATE)),
  (9009, 'Закуп зарядок', 'Кабели и адаптеры', 'Тауар сатып алу', 52000, LEAST(date_trunc('month', CURRENT_DATE)::date + 9, CURRENT_DATE)),
  (9010, 'Доставка товара', 'Такси/курьер от поставщика', 'Жеткізу', 7500, LEAST(date_trunc('month', CURRENT_DATE)::date + 5, CURRENT_DATE)),
  (9011, 'Реклама в Instagram', 'Таргет на неделю', 'Жарнама', 25000, LEAST(date_trunc('month', CURRENT_DATE)::date + 7, CURRENT_DATE)),
  (9012, 'Печать ценников', 'Ценники и наклейки', 'Жарнама', 4800, LEAST(date_trunc('month', CURRENT_DATE)::date + 3, CURRENT_DATE)),
  (9013, 'Хозтовары', 'Салфетки, моющие средства', 'Шаруашылық', 3600, LEAST(date_trunc('month', CURRENT_DATE)::date + 6, CURRENT_DATE)),
  (9014, 'Банковская комиссия', 'Обслуживание терминала', 'Басқа', 5200, LEAST(date_trunc('month', CURRENT_DATE)::date + 1, CURRENT_DATE))
ON CONFLICT (expense_id) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  category = EXCLUDED.category,
  amount = EXCLUDED.amount,
  expense_date = EXCLUDED.expense_date;

INSERT INTO public.store_openings (
  opening_id, employee_id, full_name, date, time, opened_at, close_time, closed_at
) VALUES
  (
    'demo-opening-101',
    101,
    'Айгерім Садыкова',
    CURRENT_DATE,
    '09:00:00',
    (CURRENT_DATE::timestamp + time '09:00:00') AT TIME ZONE 'Asia/Almaty',
    NULL,
    NULL
  )
ON CONFLICT (opening_id) DO UPDATE SET
  employee_id = EXCLUDED.employee_id,
  full_name = EXCLUDED.full_name,
  date = EXCLUDED.date,
  time = EXCLUDED.time,
  opened_at = EXCLUDED.opened_at,
  close_time = EXCLUDED.close_time,
  closed_at = EXCLUDED.closed_at;

SELECT setval('public.customers_customer_id_seq', GREATEST((SELECT COALESCE(MAX(customer_id), 0) FROM public.customers), 100));
SELECT setval('public.employees_employee_id_seq', GREATEST((SELECT COALESCE(MAX(employee_id), 0) FROM public.employees), 100));
SELECT setval('public.products_product_id_seq', GREATEST((SELECT COALESCE(MAX(product_id), 0) FROM public.products), 100));
SELECT setval('public.orders_order_id_seq', GREATEST((SELECT COALESCE(MAX(order_id), 0) FROM public.orders), 100));
SELECT setval('public.order_items_order_item_id_seq', GREATEST((SELECT COALESCE(MAX(order_item_id), 0) FROM public.order_items), 100));

COMMIT;
