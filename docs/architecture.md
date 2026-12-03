# Architecture

## Layers

1. **Browser (React, TanStack Router).** Pages and components in `src/routes` and `src/components`. The browser keeps only the session token (`src/lib/session.ts`). It never talks to the database tables directly.
2. **Server functions (TanStack Start).** Files `src/lib/*.functions.ts` (for example `auth.functions.ts`, `employees.functions.ts`, `db.functions.ts`). Every function validates its input, verifies the session token and checks the role before it touches data.
3. **Database (Supabase / PostgreSQL).** Tables are defined in `supabase/migrations`. Row Level Security is enabled on every table; the policies allow only `service_role`. Only the server (`src/integrations/supabase/client.server.ts`) uses that key.

```
Browser  --token-->  Server functions  --service role-->  Supabase (RLS on)
                      (validate, verify token, check role)
```

## Roles

| Role | Access |
|---|---|
| seller | sales, cash register, own account |
| admin | everything, including the Employees section and expenses |
| executive | same manager rights as admin |

## Main data flows

- **Sign-in:** username + password -> `loginSeller` -> Supabase Auth -> signed session token.
- **Every request:** token -> `verifyToken` -> account re-read from `employee_accounts` (active, role, session_version).
- **Employees:** administrator -> `createStaff` / `updateStaff` / `resetStaffPassword` / `deleteStaff` / `setStaffPhoto`.

## Secrets

Configuration comes from environment variables (see `.env.example`). The real `.env` is not in the repository.
