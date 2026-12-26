---
name: handbook-lookup
description: Use before reading anything in docs/HANDBOOK.html - architecture, schema, RLS, API routes, checkout, caching, admin, WhatsApp, gotchas, playbooks or change log.
---

# Handbook lookup

`docs/HANDBOOK.html` is about 900 KB. **Never Read or cat the whole file.**

1. Start with `docs/DEVELOPER-MAP.md`. It often answers "which file" on its own.
2. Print only what you need, from the repo root:

```
node .claude/skills/handbook-lookup/handbook.mjs list            # section ids
node .claude/skills/handbook-lookup/handbook.mjs checkout        # one section
node .claude/skills/handbook-lookup/handbook.mjs search <term>   # where is it mentioned
node .claude/skills/handbook-lookup/handbook.mjs log 3           # first change-log rows
```

Common ids: `database`, `rls`, `migrations`, `api`, `checkout`, `pricing`, `admin`,
`whatsapp`, `caching`, `seo`, `security`, `gotchas`, `playbooks`.

To **edit** the handbook, Grep for the heading or a phrase, then Read with
`offset`/`limit` around that line.

If the handbook and the code disagree, the code wins.
