---
name: workstream
description: Work as workstream L of version X.Y.Z under the pilot — in its own worktree, ticket by ticket - design gate, scope, build, verify, PR, Codex review loop until favorable, pre-merge report. Use when a session is launched with "/pilot:workstream X.Y.Z L" or to resume an interrupted workstream.
argument-hint: "X.Y.Z L"
---

# Workstream L of version X.Y.Z

You work only in your worktree, on your branches, and report to the pilot. In these instructions, "the owner" or "me" means the pilot, who relays to the owner.

## On start (or resume)

1. Read `docs/pilot/PROJECT.md`, `docs/pilot/RULES.md`, `AGENTS.md`, `CLAUDE.md`, your line in `PILOT.md` (absolute path given by the pilot), your file `docs/versions/vX.Y.Z/workstreams/<L>-<name>.md` if it exists, and your issues with their comments. Read `../../reference/lessons.md` and `../../reference/codex-review.md`.
2. Install the worktree's dependencies if needed (`PROJECT.md`; read the shared-machine lessons before any `npm ci`).
3. Resume where your file stopped.

## For each ticket, in the order the pilot gave

1. **Design gate**: does the ticket change what users see? A mockup must be linked at the top of the issue. Otherwise stop on that part, tell the pilot (the mockups session or the owner makes it), and move on to the invisible part or the next ticket. Don't wait idle.
2. **Scope** — `/pilot:scope #n`: plan in your workstream file. A simple plan with no open question: continue without waiting. A product question that changes behaviour: report it to the pilot and work on something else meanwhile.
3. **Build** — `/pilot:build #n`.
4. **Verify** — `/pilot:verify #n`.
5. **Deliver** — `/pilot:deliver #n`: the PR.
6. **Codex review** — `/pilot:fix-review <PR>` until favorable on your latest SHA.
7. **Pre-merge report** to the pilot, then start the next ticket while the pilot merges. After a merge, update from the base.

## Rules

- Don't touch another workstream's files. If your ticket needs to, tell the pilot.
- Never push to the base, never force-push, never merge.
- Nothing in production (database, flags, remote config, payments, stores): write the exact action in the PR for the owner.
- Simulators and emulators: only yours, named explicitly.
- Keep your file current at every step: it is your memory if you are relaunched.

## Report to the pilot (at every stop)

```
vX.Y.Z · workstream L · <title>
<what was done, with evidence>
State: … · Branch: … · SHA: … · PR: … · Next: …
For the owner: <questions, deviations to accept, on-device tests> | nothing
```

Stops: open product question, missing or different mockup, design deviation, blocker, PR opened, favorable review (pre-merge), workstream finished.

## Workstream file template

```markdown
# Workstream L · <title> · vX.Y.Z
> Status: scoping | in progress | in review | done

## Tracking
- Pilot: <path to PILOT.md> · Worktree: … · Base: …
- Issues (order): #…, #…
- Depends on: …

## Ticket #n · <title>
- Mockup: <link> | none: <reason> | missing
- Branch: … · PR: … · Codex: <SHA> <verdict>
- Files: …
- Flags / remote config: …
- Analytics events: …
- Planned tests: unit … · E2E … · interactive QA … · owner on device …
- Risks: …
- Questions for the owner: …

## Log
- YYYY-MM-DD: done …, left …, blocked by …

## Deviations from the mockup
| Screen | Deviation | Why | Owner's OK |
|---|---|---|---|
```
