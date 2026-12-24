# Calculator

- `public/` – the app, sign-in page (`/account`) and admin portal (`/admin`)
- `src/worker.js` – Cloudflare Worker for `/api/*`
- `supabase/migrations/` – database tables and access rules (already applied)
- `test/access.sql` – checks the access rules, then undoes itself

## Cloudflare build settings
| Setting | Value |
|---|---|
| Production branch | `main` |
| Build command | *(leave empty)* |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` |

`name` in `wrangler.jsonc` must match the Worker's name in Cloudflare.
