CREATE OR REPLACE FUNCTION public.validate_employee_account()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.role NOT IN ('owner','admin','seller') THEN RAISE EXCEPTION 'invalid role'; END IF;
  IF NEW.gender IS NOT NULL AND NEW.gender NOT IN ('male','female') THEN RAISE EXCEPTION 'invalid gender'; END IF;
  IF NEW.username !~ '^[a-z0-9._-]{3,32}$' THEN RAISE EXCEPTION 'invalid username'; END IF;
  NEW.updated_at = now();
  RETURN NEW;
END $function$;