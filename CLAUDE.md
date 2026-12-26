@AGENTS.md

# CLAUDE.md — global architecture, commands, style, working agreement

> `@AGENTS.md` above is included verbatim (Next.js 16 warning + the architecture-reference
> pointer). Safety boundaries and refactoring rules live in **`AGENT.md`**. The optimisation
> backlog lives in **`IMPROVEMENTS.md`**. On-demand SOPs live in **`.claude/skills/<name>/SKILL.md`**.

## What this is

TOHFA — a single-store Indian e-commerce site (premium brass handicrafts + adjacent
categories). Next.js 16 App Router · React 19 · TypeScript (strict) · Supabase
(Postgres + Storage) · Razorpay payments · WhatsApp via Green API · Vercel (Hobby).

**Start with `docs/DEVELOPER-MAP.md` ("where do I change X?").** Before an architectural change, read the
relevant section of `docs/HANDBOOK.html` with the **`handbook-lookup`** skill (schema, RLS, API routes,
checkout, caching, admin, WhatsApp, gotchas, Change log). Never read the whole file: it is ~900 KB.

## Commands

| Task | Command |
| --- | --- |
| Dev server | `npm run dev` (http://localhost:3000, CSP disabled in dev) |
| Production build | `npx next build` (route analysis + typecheck; ~2–4 min; product pages are force-dynamic, not prerendered) |
| Typecheck only | `npx tsc --noEmit` |
| Unit tests | `npm test` (Vitest; ~447 tests across 35 files — money math, signatures, TOTP, checkout reducer, RLS probes, notifications…) |
| Single test file | `npx vitest run app/utils/<name>.test.ts` |
| Lint | `npm run lint` — **known to be non-clean** (pre-existing `no-explicit-any` /
  `set-state-in-effect` debt). Next 16 does **not** run ESLint during `next build`, so
  deploys are unaffected. Don't add *new* lint errors; don't treat the existing ones as
  yours. |

There is **no** `.env.local.example`. Populate `.env.local` from §4 of
`docs/HANDBOOK.html`. Migrations are hand-run SQL in `supabase/migrations/` (no CLI
wired up) — the two base tables (`products`, `orders`) have no migration file.

## Code style (match the surrounding file)

- **Comments carry the *why*.** This codebase is heavily commented with the reasoning
  behind non-obvious choices (cost tradeoffs, race windows, "deliberately not X"). Keep
  that density. A new non-obvious decision gets a comment explaining the alternative you
  rejected.
- **Server vs client.** Storefront reads: Server Components → `supabaseAdmin` (service
  role) wrapped in `unstable_cache` (`app/utils/storeQueries.ts`). Writes / third-party
  calls / live reads: Route Handlers. `"server-only"` guards the service-role client.
- **Best-effort side effects.** WhatsApp / email / analytics sends `try/catch` and log;
  they never block the action that triggered them. Follow that pattern.
- **Fail closed on security config.** Missing `ADMIN_PASSWORD` / `ADMIN_TOTP_SECRET` →
  the route 500s rather than falling back to a default.
- **Never trust the client at checkout.** Re-price from DB, re-validate coupons, re-check
  stock and `hidden`, re-verify the OTP token — server-side, every time.
- **Shared constants over "keep in sync" comments** (e.g. `app/utils/stock.ts`).
- **5xx bodies are generic.** Use `serverErrorResponse` from `app/utils/apiError.ts`;
  log the real error, don't echo it. (4xx validation messages are user-facing and fine.)
- TypeScript strict; path alias `@/*` → repo root (mirrored in `vitest.config.ts`).
- Tailwind v4; **10 colour themes**, each a `:root[data-theme="<slug>"]` block of 14 semantic tokens in
  `globals.css` (the rest `color-mix()`-derived), set as `data-theme` on `<html>` by a blocking script in
  `layout.tsx` (registry: `app/utils/themes.ts`). `sand`/`ink` = the old light/dark. No `.dark` class and
  no `dark:` variants anywhere — storefront and admin (`docs/DESIGN-theming.md`).
- **Docs are self-contained.** `docs/HANDBOOK.html` must stay CDN-free — system
  fonts, inline SVG, no `<script>`, no external assets.

## Working agreement

Batch → verify → deploy → docs sync → recommend. Full steps: the **`ship-batch`** skill (load it
before committing, pushing or opening a PR). Always true:

- **One PR at a time**; never stack branches.
- **Deploy only when the owner says so.** `main` is branch-protected.
- **Report real verification results**; an unverifiable payment-path change is a proposal.
- **Docs never gate a deploy**: code PRs carry code and tests only.

## Cost / liability guardrail

Do **not** implement, without explicit owner go-ahead, anything that: incurs a paid
service or plan (Supabase Pro, paid Sentry, etc.); or changes the payment / order /
webhook path in a way that could cause lost orders, double charges, or refunds. These are
flagged 💰 / ⚠️ in `IMPROVEMENTS.md`. Everything else that is genuinely low-risk and free
can be batched and shipped.
