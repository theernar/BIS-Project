CREATE POLICY "Server manages push devices" ON public.push_devices FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Server manages push events" ON public.cash_push_events FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "Server manages push deliveries" ON public.cash_push_deliveries FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE INDEX cash_push_deliveries_device_idx ON public.cash_push_deliveries(device_token);