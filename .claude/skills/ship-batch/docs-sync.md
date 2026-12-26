# Docs sync

A separate docs-only PR, opened once the code PR is merged and no other PR is open. Several
shipped changes can share one. It never holds up a pending code change.

- `docs/HANDBOOK.html`: the affected sections (find them with the `handbook-lookup` skill)
  and a dated Change-log row at the top of the table (IST date + time, what, files, how
  verified). Keep it self-contained: no CDN, `<script>`, remote font or external image.
- New kind of thing added: update the playbooks section (`#playbooks`).
- `docs/DEVELOPER-MAP.md`: only if a named path, tab or route moved.
- `IMPROVEMENTS.md`: move shipped items to the top of `docs/IMPROVEMENTS-ARCHIVE.md`
  (Read only the first lines of the archive to insert).
- Handbook artifact: **republish only when the owner asks**, because it requires reading the
  whole live copy. URL: https://claude.ai/code/artifact/7aa7da6c-f415-4e08-a840-669955210d9d
- If skipping the sync, say exactly what is left undocumented.
