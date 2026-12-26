---
name: add-migration
description: Use when adding or changing a Supabase table, column, index, RPC or RLS policy.
---

# Add a migration

Migrations are SQL files in `supabase/migrations/`, run **by hand** by the owner in the
Supabase SQL editor (no CLI). There is one shared live project and no staging.

1. Next number: list the folder, add one (`NNNN_short_name.sql`).
2. Make it fully idempotent: `add column if not exists`, `create table if not exists`,
   `insert ... on conflict do nothing`.
3. Head comment: WHAT, WHY, and whether it must run **before** the code deploys.
4. New table: `alter table <t> enable row level security;` and **no** anon policy. Never
   loosen an existing policy.
5. New server-called RPC: `revoke ... from public, anon, authenticated`, **then**
   `grant execute ... to service_role`.
6. `products` and `orders` have no create migration; check `types/db.ts` for their columns.
7. Update `types/db.ts` (`npm run gen:types` needs a linked CLI; otherwise edit by hand).
8. No `drop`, `truncate` or bulk `update` on `products`/`orders` without owner sign-off.

After the owner runs it: have them check `select * from pg_policies` for stray permissive
policies, and run `npm test` (includes the RLS probes).

Code that reads a new column must not reach production before the SQL has run. Say this
clearly when handing over.
