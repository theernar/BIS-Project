# Security

## Authorization (`src/lib/auth.functions.ts`)

- Users sign in with a username and a password. The server cuts the username to 32 and the password to 128 characters and accepts only usernames of 3-32 characters: `a-z`, `0-9`, `.`, `_`, `-`.
- Sign-in goes through Supabase Auth. A wrong password and an unknown user give the same message, so usernames cannot be discovered.
- The role and the active status come only from the `employee_accounts` table, never from the browser. A disabled account cannot sign in.

## Login limit: 5 attempts, 5 minutes

- Every wrong login or password adds 1 to `failed_count` in the `login_attempts` table.
- At 5 failures the username is locked for 5 minutes (`locked_until`) and the counter is reset.
- A correct sign-in deletes the row.
- The counter is stored in the database, so refreshing the page or using another device does not bypass it. `loginLockStatus` returns the remaining seconds for the countdown.

## Session token (`src/lib/session-token.server.ts`)

- Token = base64 payload + HMAC-SHA256 signature, valid 30 days.
- On every request `verifyToken` checks the signature and the expiry, then reads the account again. A deactivated account, a changed role or a changed `session_version` (for example after a password reset) ends the old session at once.

## Employees section (`src/lib/employees.functions.ts`)

- There is no public sign-up. Only an administrator registers employees and sets the login and the password.
- Every function starts with `asAdmin`: verified token, role `admin` or `executive`.
- `createStaff` validates all fields (password 8-72 characters), checks that the login is free and rolls back everything if one step fails.
- `updateStaff` and `resetStaffPassword` increase `session_version` when the role, login, active status or password changes.
- An administrator cannot remove his own manager role, deactivate himself or delete himself.
- Photos: JPG, PNG or WEBP up to 5 MB, private bucket, signed links valid 1 hour.

## Database

Row Level Security is enabled on all tables; policies allow only `service_role`. The browser has no direct access to the tables.

## Known limits

- The lock is per username, so someone can lock a real user on purpose. There is no limit per IP address.
- The signature is compared with `!==` (not a constant-time comparison).
- The signing key is derived from `SUPABASE_SERVICE_ROLE_KEY`; a separate secret would be better.
- The token is stored in `localStorage`, so an XSS bug could expose it.
- The password rule checks only the length.
