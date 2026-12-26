---
name: ship-batch
description: Use when committing, pushing, opening a PR, deploying, or syncing docs after a merge in this repo.
---

# Ship a batch: batch, verify, deploy, docs sync, recommend

## 1. Batch
- Small, related changes; surgical diff. **One PR at a time**: never stack branches.
  Wait for the merge, `git checkout main && git pull`, delete the branch, then start the next.
- Several independent changes ship as a sequential queue. A large batch stays one PR.
- **Keep deploys few.** Collect related changes on one branch and push once, when the batch
  is ready: every push reruns CI, and every merge into `main` redeploys production. Don't
  push or open the PR until the owner says the batch is complete (urgent fixes excepted).

## 2. Verify
`npx tsc --noEmit`, `npm test`, `npx next build` (exit 0), `npx eslint <changed>` (no *new*
errors). Report actual results. No running app or live Supabase/Razorpay to test against
means a payment-path change is a proposal, not done.

## 3. Deploy (only when the owner says so)
- `main` is branch-protected (direct push is rejected): branch from `main`, commit, push,
  open a PR, wait for the `verify` check (`tsc` + `npm test` + `next build`).
- On "deploy": re-verify the merged HEAD (`next build` + `npm test`), then merge. Vercel
  deploys from the merge commit. Then resync `main` and delete the branch (local + remote).
- `gh` is not installed: push and have the owner click Merge, or use the API with a token if given.
- Code PRs contain code and tests only. Docs never gate, delay or ride along with a deploy.
  An emergency fix ships immediately with nothing documented.

## 4. Docs sync (after the merge)
Follow [docs-sync.md](docs-sync.md).

## 5. Recommend
End with a short prioritised "what next": new issues, deferred items, follow-ups. Put
durable ones in `IMPROVEMENTS.md`.
