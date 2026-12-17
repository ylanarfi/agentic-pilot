---
name: fix-review
description: Run and handle the Codex review of a PR in a loop — comment, run scripts/pilot/codex-review.sh, reproduce and fix each finding by severity with a test, answer finding by finding, re-run until favorable on the latest SHA with no P0/P1/P2, then give the pilot the pre-merge report.
argument-hint: "PR number"
---

# Codex review loop for a PR

Follow `../../reference/codex-review.md` exactly. In short:

1. **Comment first** (`gh pr comment`): first pass = delivery and evidence; re-review = finding by finding (number, cause, fix with file, verification) and the new SHA.
2. **Run** `CODEX_MODEL=<review model from PROJECT.md> bash scripts/pilot/codex-review.sh <PR> "vX.Y.Z · workstream L"` in the background; wait for the notification.
3. **Read** the review; note the reviewed SHA. Verify any "disappeared" claim on that SHA before acting.
4. **Fix by severity** (P0 first): reproduce, fix with a test that covers it, or disagree with evidence and tell the pilot. Log each P0–P2 you fix in the version's `FEEDBACK.md` in the main checkout (absolute path from the pilot, next to `PILOT.md`), with your profile: it becomes a rule for your role at the end of the version.
5. Re-run typecheck, lint, tests and affected E2E; push (never force); back to step 1.
6. More than four passes: stop and summarise to the pilot (split the PR or write the state table).
7. **Favorable on the latest SHA, no open P0/P1/P2**: send the pilot the pre-merge report (§4), then start your next ticket.
