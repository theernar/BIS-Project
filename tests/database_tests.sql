-- Database tests for Aza Market.
-- Run ONLY on a test database, after all migrations and seed/demo.sql.
-- Everything is rolled back at the end.
BEGIN;

-- Test 1: demo data is present
DO $$ BEGIN
  ASSERT (SELECT count(*) FROM public.products WHERE product_id BETWEEN 101 AND 105) = 5, 'expected 5 demo products';
  ASSERT (SELECT count(*) FROM public.orders WHERE order_id BETWEEN 101 AND 103) = 3, 'expected 3 demo orders';
  RAISE NOTICE 'PASS 1: demo data';
END $$;

-- Test 2: each demo order total equals the sum of its items
DO $$ BEGIN
  ASSERT NOT EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.order_id BETWEEN 101 AND 103
      AND o.total_amount IS DISTINCT FROM
        (SELECT sum(i.quantity * i.unit_price) FROM public.order_items i WHERE i.order_id = o.order_id)
  ), 'order total does not match its items';
  RAISE NOTICE 'PASS 2: order totals';
END $$;

-- Test 3: stock cannot be negative
DO $$ BEGIN
  UPDATE public.products SET stock_qty = -1 WHERE product_id = 101;
  RAISE EXCEPTION 'FAIL 3: negative stock was accepted';
EXCEPTION WHEN check_violation THEN RAISE NOTICE 'PASS 3: negative stock rejected';
END $$;

-- Test 4: quantity in a sale must be above zero
DO $$ BEGIN
  UPDATE public.order_items SET quantity = 0 WHERE order_item_id = 101;
  RAISE EXCEPTION 'FAIL 4: zero quantity was accepted';
EXCEPTION WHEN check_violation THEN RAISE NOTICE 'PASS 4: zero quantity rejected';
END $$;

-- Test 5: a sale item cannot point to a missing product
DO $$ BEGIN
  UPDATE public.order_items SET product_id = -999 WHERE order_item_id = 101;
  RAISE EXCEPTION 'FAIL 5: missing product was accepted';
EXCEPTION WHEN foreign_key_violation THEN RAISE NOTICE 'PASS 5: missing product rejected';
END $$;

-- Test 6: deleting an order deletes its items
DO $$ BEGIN
  DELETE FROM public.orders WHERE order_id = 101;
  ASSERT NOT EXISTS (SELECT 1 FROM public.order_items WHERE order_id = 101), 'order items were not deleted';
  RAISE NOTICE 'PASS 6: cascade delete';
END $$;

-- Test 7: Row Level Security is enabled on every public table
DO $$ BEGIN
  ASSERT NOT EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity
  ), 'a table has Row Level Security disabled';
  RAISE NOTICE 'PASS 7: row level security';
END $$;

ROLLBACK;
