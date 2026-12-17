# <project> · instructions for the Codex reviewer

Codex **reviews** pull requests. It does not build features, merge or publish.

## Before each review
1. Read `CLAUDE.md` (product rules, technical rules, security, definition of done) and `docs/pilot/PROJECT.md` (product compass). They apply to the review.
2. Read the learned rules of the workstream's profile (`docs/pilot/agents/<profile>.md`, profile named in the PR's "Skills used"); breaking one is at least a P2.
3. Read the linked issue, the workstream file in `docs/versions/vX.Y.Z/workstreams/` and the version's `PILOT.md` when available.
4. For any changed screen, compare with the mockups in `design/` and with the captures attached to the PR.

## Header
Start every review with `vX.Y.Z · workstream L · PR #n · SHA <reviewed sha>`. The pilot uses it to route findings.

## Review guidelines
Classify every finding by severity, with evidence (file, line, reproducible scenario):
- **P0**: security or privacy flaw (secret key, missing or wrong access control, another user's data), data loss, crash, wrong purchase or subscription, production at risk.
- **P1**: behaviour contradicts decisions, spec or mockups; offline broken; non-idempotent sync or rewards; regression; important case untested.
- **P2**: hard-coded text, colour or spacing; missing language; accessibility; layout tied to device model or orientation; missing test ID on an E2E journey; avoidable debt.
- **P3**: readability, naming, simplification. Optional.

Also check:
- 1:1 with the mockups (every deviation listed in the PR and accepted by the owner);
- every visible feature ships with an E2E test, every bug fix with a test that reproduces it; E2E checks behaviour (navigation, state kept, no crash), not visuals;
- migrations are versioned and tested;
- the PR does not touch `design/` (except a design PR) or production;
- the experience checklist of the PR against the product compass and the experience charter.

A verdict is **favorable** if no P0 or P1 remains open on the reviewed SHA. P2 findings are fixed in the PR and checked by the next pass; a P2 still open at the second pass becomes a follow-up issue and does not block. Always state the reviewed SHA and what was not checked (native build, E2E, device).

**Second pass**: review only the diff since the previous reviewed SHA (`git diff <reviewed sha>..HEAD`, plus base files merged in only if they caused a conflict). Block only on a P0 or P1 that the fixes introduced or left open. No new finding on code already reviewed, except a P0.

## After the review
The review is run by the workstream with `scripts/pilot/codex-review.sh` and posted as **one** review on the PR (no inline comments). Number findings within their severity (P1.1, P1.2…). Claude Code answers in one PR comment, finding by finding. On re-review, Codex starts with a tracking table of previous findings. A finding is closed when Codex declares it fixed on the reviewed SHA.
