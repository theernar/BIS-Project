# Demo seed

`demo.sql` adds repeatable sample customers, employees, products, orders, order items,
expenses and a store-opening record.

Run it with the Supabase CLI after migrations:

```sh
supabase db reset
supabase db push
psql "$SUPABASE_DB_URL" -f supabase/seed/demo.sql
```

The seed only uses public business tables. It does not create Supabase Auth users or
`employee_accounts` records; those accounts must be created through the application.
