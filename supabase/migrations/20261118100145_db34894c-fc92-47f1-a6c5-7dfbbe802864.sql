CREATE TABLE public.employee_accounts (
  employee_id integer PRIMARY KEY REFERENCES public.employees(employee_id) ON DELETE RESTRICT,
  auth_user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  role text NOT NULL DEFAULT 'seller',
  active boolean NOT NULL DEFAULT true,
  session_version integer NOT NULL DEFAULT 1,
  phone text NOT NULL DEFAULT '',
  birth_date date,
  gender text,
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.employee_accounts TO service_role;
ALTER TABLE public.employee_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Server manages employee accounts" ON public.employee_accounts FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.validate_employee_account() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.role NOT IN ('admin','seller') THEN RAISE EXCEPTION 'invalid role'; END IF;
  IF NEW.gender IS NOT NULL AND NEW.gender NOT IN ('male','female') THEN RAISE EXCEPTION 'invalid gender'; END IF;
  IF NEW.username !~ '^[a-z0-9._-]{3,32}$' THEN RAISE EXCEPTION 'invalid username'; END IF;
  NEW.updated_at = now();
  RETURN NEW;
END $$;
CREATE TRIGGER employee_accounts_validate BEFORE INSERT OR UPDATE ON public.employee_accounts FOR EACH ROW EXECUTE FUNCTION public.validate_employee_account();