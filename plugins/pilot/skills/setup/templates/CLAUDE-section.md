## How we work (pilot method)

This repository uses the pilot method (`/pilot:*` skills). Read `docs/pilot/PROJECT.md` and `docs/pilot/RULES.md` before acting.

- One **pilot** session per version (`/pilot:start X.Y.Z`) plans, launches workstreams on its own, tracks `docs/versions/vX.Y.Z/PILOT.md` and merges.
- **Workstreams** (`/pilot:workstream X.Y.Z L`) build in their own worktree and report to the pilot.
- The owner is involved only for product decisions, manual tasks nobody else can do, and irreversible steps.
- Mockups first for anything visible; one PR per ticket; Codex review favorable on the latest SHA before merge; merges only through `scripts/pilot/merge-pr.sh`.
- Never without the owner's explicit OK: production data or config, store submission, publishing, tags and releases, developer-portal changes, secrets in the repo.
