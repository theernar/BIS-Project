CREATE OR REPLACE FUNCTION public.validate_employee_account() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.role NOT IN ('admin','seller','executive') THEN RAISE EXCEPTION 'invalid role'; END IF;
  IF NEW.username !~ '^[a-z0-9._-]{3,32}$' THEN RAISE EXCEPTION 'invalid username'; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;