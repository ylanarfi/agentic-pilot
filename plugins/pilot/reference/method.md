# The method in one page

The golden rule: **mockup first for anything visible, one PR per ticket, a favorable Codex review on the latest SHA before any merge, and evidence before announcing anything.**

## Roles

| Who | Does | Never does |
|---|---|---|
| **Owner** (you, the human) | decides product and priorities, validates mockups and design deviations on animated previews, tests on real devices when a ticket asks, signs in to their own accounts, approves the SHA to build, submit and tag | write code, open or merge PRs, run reviews or scripts |
| **Pilot** (one Claude Code session per version) | reviews the issues, splits the version into workstreams, launches them on its own, tracks the dashboard, triages questions, merges ready PRs, keeps the scope | write product code |
| **Workstream** (one linked session per category of tickets, in its own git worktree) | scopes, builds, tests, opens the PR, runs the Codex review, fixes until favorable, reports to the pilot | merge, touch another workstream's files, talk product with the owner directly |
| **Decisions desk** (linked session) | puts **one** decision or manual task at a time in front of the owner, with context and a recommendation, and reports answers word for word | decide for the owner, mix two topics |
| **Mockups / UX** (linked session) | journey audits, experience charter, mockups in the design tool, animated previews, second opinion from Codex | write app code |
| **Codex** (CLI, read-only) | reviews every PR against `AGENTS.md`, numbered P0–P3 findings, re-reviews fixes | build features, merge |

The owner talks to the pilot and the decisions desk. Everything else (code, PRs, reviews, merges, GitHub setup) is Claude's job, without asking.

### When to involve the owner

Only for:
1. **Product decisions**: what the app does, says or looks like, priorities, scope, pricing, legal text.
2. **Manual tasks nobody else can do**: signing in to their accounts, approving a payment or a store submission, testing on their own device. Before asking, try to do it yourself (CLI, API, computer use, browser).
3. **Irreversible steps**: production, store submission, publishing, tags and releases. Explicit approval in the conversation, on the version and the SHA.

Everything technical (architecture, libraries, code structure, test strategy, splitting tickets, merge order) is decided by the pilot and the workstreams. Workstreams **start without waiting for the owner**: the pilot launches them as soon as the scope analysis is done.

## Where things live

- **Project adapter**: `docs/pilot/PROJECT.md` in the repo (template in the `setup` skill). Repo, base branch, merge mode, commands, devices, services, product compass. Read it before anything.
- **Version folder**: `docs/versions/vX.Y.Z/` in the main checkout: `PILOT.md` (dashboard), `DECISIONS.md` (owner queue), `workstreams/<L>-<name>.md` (each workstream's memory). Kept as an uncommitted working copy during the version and synced by a `docs` PR at milestones only (otherwise the reviewer keeps re-reading a dashboard that is always stale).
- **Owner rules**: `docs/pilot/RULES.md`, standing rules the owner gave, each with its date and exact words.
- **GitHub**: milestone `vX.Y.Z` = the version; one issue = one PR.
- **Docs tool** (Notion, Docs, wiki): optional, updated on the triggers `AGENTS.md` defines.

## The cycle of a ticket

```
Issue ─▶ Design gate ─▶ Scope (workstream file) ─▶ Code + tests ─▶ Verify ─▶ PR
   ─▶ Codex review ⇄ fixes (until favorable on the latest SHA) ─▶ Pre-merge check ─▶ Merge (pilot) ─▶ Docs
```

## The cycle of a version

```
Review issues ─▶ Scope analysis ─▶ Workstreams (waves of ≤ 3) ─▶ all merged
   ─▶ Acceptance (E2E + interactive QA on the candidate SHA) ─▶ pre-build check ─▶ build
   ─▶ beta (TestFlight / Play internal / staging) ─▶ owner tests ─▶ pre-submit check
   ─▶ submit / deploy (owner's explicit OK) ─▶ release ritual ─▶ frictions feed the next version
```

## Non-negotiable rules

1. **Linked sessions, never hidden agents** for workstreams. The owner follows everything in the sidebar. Subagents are for wide reads inside a session.
2. **One topic per session.** An idea outside the version becomes an issue in another milestone.
3. **At most three code workstreams at once**, on separate files. The pilot plans dependencies and merge order.
4. **One PR per ticket**, reviewable in one pass (under ~800 changed lines excluding tests). Bigger tickets are split.
5. **Design gate**: nothing visible is coded without a mockup linked at the top of the ticket. A missing mockup is requested, never invented, never hidden by default.
6. **Merge** only by the pilot, with `merge-pr.sh`, on the SHA Codex reviewed favorably, CI green, deviations accepted, questions answered.
7. **Nothing irreversible without the owner**: store submission, publishing, production data, flags or remote config, tags and releases, developer-portal changes.
8. **Evidence**: a build, review, CI run, QA pass or submission is announced only with its proof (link, SHA, command output). "Should work" is not proof.
9. **Every workstream report** starts with `vX.Y.Z · workstream L · <title>` and ends with state, branch, SHA, PR, next step, then **"For the owner:"** (or "nothing").
10. **Look before asking**: before any question, search the tickets, comments, docs and past decisions.
11. **Visual validation only**: UX/UI is validated on a visual, animated preview, never on a text description.
