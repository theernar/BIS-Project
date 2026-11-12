ALTER TABLE public.order_items ADD CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(order_id) ON DELETE CASCADE;
ALTER TABLE public.order_items ADD CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(product_id);
ALTER TABLE public.defects ADD CONSTRAINT defects_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(product_id);
ALTER TABLE public.defects ADD CONSTRAINT defects_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(employee_id);
ALTER TABLE public.orders ADD CONSTRAINT orders_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES public.customers(customer_id);
ALTER TABLE public.procurements ADD CONSTRAINT procurements_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(employee_id);
ALTER TABLE public.stock_movements ADD CONSTRAINT stock_movements_procurement_id_fkey FOREIGN KEY (procurement_id) REFERENCES public.procurements(procurement_id) ON DELETE CASCADE;
ALTER TABLE public.stock_movements ADD CONSTRAINT stock_movements_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(product_id);