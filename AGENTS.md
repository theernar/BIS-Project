<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Staff sign-in: username/password via Supabase Auth (internal username-based emails) in `loginSeller`; role/status/session_version live in the server-only employee_accounts table and verifyToken rechecks them on every call; employee accounts change only through admin server functions in employees.functions.ts (never the browser sync). Why: admin-controlled accounts with instant deactivation and no browser-side role trust.
- Business data is mirrored to Supabase: crm-store keeps an in-memory/localStorage copy, setDB pushes row diffs via db.functions (server-only service role, HMAC session token from loginSeller), and polls every 5s for remote edits. Why: one shared database editable from the site or Supabase, with read-only offline cache.
- Procurement receipt totals are cumulative; update stock only by the difference and append a before/after audit entry in the same store mutation. Why: repeated saves and delivery corrections must not duplicate inventory.
- Order stock projections use a pure display-only helper and local draft state, never inventory mutations. Why: requested quantities must not count as physically received stock.
- Offline shell uses vite-plugin-pwa generateSW with NetworkFirst navigations and precached hashed assets; registration only occurs through src/lib/pwa.ts after hydration with preview, iframe, and kill-switch guards. Why: offline access must not stale-cache editor previews or server calls.
- Financial mutations reject offline requests without a queue; cash closing waits for pending saves and uses a server-validated atomic close/outbox operation. Why: notifications and completed days must follow confirmed sales persistence.
- Keep legacy customer and order-line records internally for historical sales and stock calculations, but expose no customer or order-line management UI. Why: removing frontend sections must not erase financial history.
- Render the dashboard at /dashboard and redirect / there; product list and dedicated detail routes share ProductWorkspace for editing. Why: removed home navigation and full-page details must preserve entry links and product management.
- Expenses live in the browser store (db.expenses); monthly reports use pure helpers in src/lib/expense-logic.ts and admin-only pages via AdminOnly + session role. Why: keep reports consistent with sales data and gate admin features.
- Store opening records live in db.store_openings (Asia/Almaty date/time, one per cash session id) with pure helpers in src/lib/opening-logic.ts. Why: dedupe refreshes and keep stats derived from real openings.
- Seller performance uses a read-only helper over authenticated employee IDs, Paid orders and unique closed opening dates; keep the administrator profile separate. Why: monthly salary and bonus counts stay idempotent without changing cash-register writes or unrelated admin screens.
- Interface translations use a central dictionary and reactive language store, with authenticated preferences in app_meta; business values are never passed through translation. Why: all pages switch consistently without rewriting stored data.
- Push devices and delivery claims are server-only; Firebase uses a dedicated messaging-worker scope separate from the offline shell. Why: prevent seller subscriptions, duplicate sends and worker conflicts.
- Employee photos live in the private employee-photos bucket (path in employee_accounts.photo_path), written only via admin server functions and shown through short-lived signed URLs. Why: staff auth is custom, so the browser never touches Storage directly.
- Aza AI answers via the askAza server fn: verifyToken, then a role-scoped data snapshot (ai-context.server.ts) injected into the model instructions; sellers never receive cost prices, expenses, staff or other sellers' sales. Why: AI answers stay factual and respect role permissions with keys server-side.
- Role access for the browser sync is enforced on the server by pure rules in src/lib/sync-policy.ts: loadRemoteDB redacts cost prices, suppliers, expenses and customers for sellers; pushChanges lets sellers change only their own sales, never delete sales/procurements/stock history, and keeps stored hidden fields; importLocalDB is manager-only. Why: UI-only hiding let sellers read and rewrite financial data via devtools.
- Website typography uses CDN-hosted JUZ40 Regular/Medium/Bold faces in src/styles.css; all font tokens share this family. Why: keep headings, controls, charts and login consistent with the supplied fonts.
