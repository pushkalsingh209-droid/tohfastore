<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Architecture reference

For "which file do I change?" start with `docs/DEVELOPER-MAP.md`. `docs/HANDBOOK.html` is a full codebase reference — database schema and migrations, RLS model, every API route, the checkout/payments flow, caching strategy, admin panel, WhatsApp integration, known gotchas, and a dated **Change log**. It is very large: read only the section you need, with the `handbook-lookup` skill. Docs are updated after the deploy (see the `ship-batch` skill).

## Companion docs

- `CLAUDE.md` — commands, code style, and the core working-agreement rules.
- `AGENT.md` — hard safety boundaries (payment path, RLS, anything with a bill) and refactoring discipline.
- `IMPROVEMENTS.md` — active optimisation backlog (Done + prioritised Active, with 💰/⚠️ flags).
- `.claude/skills/` — on-demand SOPs: `handbook-lookup`, `ship-batch`, `add-migration`, `audit-perf`, `audit-security`, `refactor`. The audit and refactor SOPs end by syncing docs and recommending next steps.
