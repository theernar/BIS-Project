# Aza Market

[![Tests](https://github.com/theernar/BIS-Project/actions/workflows/tests.yml/badge.svg)](https://github.com/theernar/BIS-Project/actions/workflows/tests.yml)

| | |
|---|---|
| **Lecture** | Friday, 13:00–16:00 |
| **Group** | 13 |
| **Team** | CRM |
| **Project** | Aza Market |

## Team

| Student ID | GitHub | Contribution |
|---|---|---|
| 24B031716 | [ak1bolatova](https://github.com/ak1bolatova) | Data & Database |
| 24B031739 | [MargulanYe](https://github.com/MargulanYe) | Architecture & Security: security review of sign-in and employee accounts, `docs/security.md`, `docs/architecture.md`, `.env.example`, `AI_USAGE.md` |
| 24B032150 | [kozhamuratoval](https://github.com/kozhamuratoval) | Testing, Analytics & Integration: unit tests and GitHub Actions test pipeline, server-side role access rules (`src/lib/sync-policy.ts`), store-date and other bug fixes, README |
| 24B030283 | [madaatai](https://github.com/madaatai) | project goals, requirements, competitor analysis, SWOT and user interaction modeling (`docs/aim-and-objectives.md`, `docs/competitor-analysis.md`, `docs/swot-analysis.md`, `docs/use-case-diagram.puml`, `docs/use-case-diagram.png`) | |
| 24B032169 | [theernar](https://github.com/theernar) | Application & Development: application development, `docs/database-architecture.md` |

## Demo components

| Component | Status | Where |
|---|---|---|
| 5+ functions | ✅ Works | Cash register and sales, products, procurement, defective goods, employees, expenses, monthly reports, Aza AI assistant |
| Multi-language | ✅ Works | Kazakh, Russian, English; chosen in *My account* and saved per user (`src/lib/translations.json`) |
| Search | ✅ Works | Products: search by name, model, brand, SKU or barcode, plus filters by category, platform, brand, model, stock and price |
| Admin panel | ✅ Works | Admin-only sections: Employees (accounts, roles, passwords, photos), Monthly expenses, Monthly report; access checked on the server |

## About the system

A web-based CRM/ERP system for **Aza Market**, a phone-accessories store in Kazakhstan.
It runs the store's daily work — cash register, sales, inventory, supplier deliveries,
defective goods, staff and expenses — and shows the owner real revenue and stock at any moment.

**Live app:** https://aza-market.lovable.app/

> Goal of the system: the store always knows its real revenue and stock.
> Key metric: sales completed as *Paid*, per day.

## Features

| Section | What it does | Who |
|---|---|---|
| **Dashboard** (`/dashboard`) | Today's paid sales and total, monthly chart, low-stock warnings, store opening times | All |
| **Products** (`/products`) | Catalog in 9 categories; search by name, model, brand, SKU or barcode; filters; dedicated product detail page | All (purchase price — managers only) |
| **Sales / cash register** (`/sales`) | Open the register, record sales (Kaspi / Halyk / Cash), edit, cancel or refund own sales, close the register | All |
| **Orders / procurement** (`/orders`) | Multi-product supplier orders, partial deliveries, stock updated only by the received difference, audit log | All |
| **Defective goods** (`/defects`) | Write off defective units; loss = purchase price × quantity | All |
| **Best seller** (`/reports/best-seller`) | Previous month's top seller by paid sales | All |
| **Employees** (`/employees`) | Create accounts, edit roles, reset passwords, upload photos, delete accounts (sales history kept) | Managers |
| **Monthly expenses** (`/expenses`) and **monthly report** (`/reports/previous-month`) | Expenses by category, revenue, best-selling product, defects | Managers |
| **My account** (`/profile`) | Seller's completed days, salary (5 000 ₸ per day), bonuses (daily sales above 50 000 ₸), language, push notifications | All |
| **Aza AI** | AI assistant in three modes (analytics, app help, recommendations), answers only from store data allowed for the user's role | All |

Other capabilities:

- **Three languages:** Kazakh, Russian, English, saved per user.
- **Installable PWA:** works offline in read-only mode; financial changes are blocked without internet (nothing is queued).
- **Push notifications** to managers: register opened or closed (with daily and monthly totals), new sale, low stock, new employee.

## Roles and security

| Role | Access |
|---|---|
| `seller` (Сатушы) | Sales, products, procurement, defects; sees and changes **only own sales**; never receives purchase prices, suppliers, expenses or customers |
| `admin` (Администратор) | Everything, including employees, expenses and reports |
| `executive` (Бизнестің бас басшысы) | Same as admin |

- Sign-in with a username and password through Supabase Auth; accounts are created only by managers.
- After 5 wrong passwords, sign-in is locked for 5 minutes.
- The server issues a signed session token (HMAC-SHA256). Every request re-checks the account's role, active status and session version, so deactivation, role change or password reset ends old sessions immediately.
- All database tables have Row Level Security enabled; only server code (service role) can access them.
- Role rules are enforced **on the server**, not only in the UI (`src/lib/sync-policy.ts`).

## Tech stack

- **Frontend:** React 19, TanStack Router / Start (SSR + server functions), Tailwind CSS 4, shadcn/ui (Radix), Recharts
- **Backend:** TanStack Start server functions, Supabase (PostgreSQL, Auth, Storage)
- **Notifications:** Firebase Cloud Messaging
- **AI:** Lovable AI Gateway
- **Build & tests:** Vite 8, vite-plugin-pwa, Vitest, Testing Library, ESLint, Prettier
- **Hosting:** Lovable Cloud

## Architecture

```
Browser (React)                          Server functions                    Supabase
───────────────                          ────────────────                    ────────
crm-store: in-memory + localStorage  ──▶  pushChanges  ── role checks ──▶     PostgreSQL
  copy of the database                    loadRemoteDB ── redaction ──◀      (RLS, service role only)
  pure business logic (*-logic.ts)        loginSeller / verifyToken  ──▶     Auth
  diffDB → only changed rows              employees.functions        ──▶     Storage (employee photos)
  refresh every 5 s                       closeCashRegister → atomic SQL function + push outbox
                                          askAza → role-scoped data snapshot → AI Gateway
```

1. All business rules (sales, stock, procurement, expenses, salaries) are **pure functions** in `src/lib/*-logic.ts`, so they are easy to test.
2. The browser keeps a copy of the data, applies a change locally, computes the changed rows and sends only them to the server.
3. The server verifies the session token, applies role rules and writes to Supabase. Every 5 seconds the browser reloads the shared data, so all devices stay in sync.
4. Closing the cash register is one atomic database function (`close_cash_for_push`) that also queues notifications exactly once.

### Database

Main tables: `products`, `orders`, `order_items`, `defects`, `procurements`, `stock_movements`,
`expenses`, `store_openings`, `employees`, `customers`.
Server-only tables: `employee_accounts`, `login_attempts`, `push_devices`, `push_events`,
`cash_push_events`, `cash_push_deliveries`, `low_stock_alerts`, `app_meta`.
Schema history: `supabase/migrations/`.

## Project structure

```
src/
src/
  routes/              pages (file-based routing)
  components/crm/      app components (shell, product and procurement workspaces, AI assistant…)
  components/ui/       shadcn/ui primitives
  lib/
    *-logic.ts         pure business logic (+ *.test.ts)
    *-actions.ts       UI actions that apply logic to the store
    *.functions.ts     server functions (auth, sync, employees, push, AI, preferences)
    *.server.ts        server-only helpers (tokens, database sync, AI context)
    sync-policy.ts     server-side role rules for data sync
    crm-store.ts       client data store and sync
    translations.json  KK / RU / EN dictionary
  integrations/supabase/  Supabase clients and generated types
supabase/migrations/   database schema
seed/                  repeatable demo data
tests/                 SQL database tests
public/                PWA manifest, icons, push service worker
docs/                  aim and objectives, competitors, SWOT, use-case and ER diagrams,
                       architecture, security, database
.github/workflows/     automatic type check and tests on every push
AI_USAGE.md            how AI tools were used and checked
```

## Running locally

Requirements: [Bun](https://bun.sh) (or Node.js 20+ with npm).

```sh
cp .env.example .env   # then fill in the values (see the table below)
bun install
bun run dev        # development server
bun run test       # unit tests (Vitest)
bun run lint       # ESLint
bun run build      # production build
```

Environment variables (the real values are set in Lovable Cloud and are never committed; `.env` is not in the repository):

| Variable | Purpose |
|---|---|
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Supabase project (public) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server database access and session-token signing (**secret**) |
| `LOVABLE_API_KEY` | AI Gateway and push connector (**secret**) |
| `FIREBASE_MESSAGING_API_KEY` | Firebase push delivery (**secret**) |

## Tests

83 unit tests in 12 files cover the core business rules: sales and stock, procurement deltas,
expenses and reports, store openings, seller salary and bonuses, push totals, offline policy,
product catalog, role access rules and app routing.

```sh
bun run test
```

## Development

The project is connected to [Lovable](https://lovable.dev/projects/845ab91a-d43c-48f2-bd4e-674675088687):
commits pushed to `main` sync to the Lovable editor and vice versa.
