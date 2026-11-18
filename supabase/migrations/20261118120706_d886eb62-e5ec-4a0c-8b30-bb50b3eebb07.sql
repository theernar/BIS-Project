ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS platform text NOT NULL DEFAULT 'universal',
  ADD COLUMN IF NOT EXISTS brand text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS models text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS sku text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS barcode text NOT NULL DEFAULT '';
UPDATE public.products SET category = 'Қосымша аксессуарлар'
WHERE category NOT IN ('Чехолдар','Қорғаныш әйнектер','Кабельдер','Зарядтау құрылғылары','Power Bank','Құлаққаптар','Ұстағыштар мен тіреуіштер','Смарт-сағат аксессуарлары','Қосымша аксессуарлар');