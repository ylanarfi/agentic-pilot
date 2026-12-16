---
name: start
description: Open or resume the pilot session of a version (mobile app or website). The pilot reviews the milestone, splits it into workstreams, launches them as linked sessions in their own worktrees without waiting, tracks PILOT.md, routes questions, runs pre-merge checks and merges. Use when the owner says "start version X.Y.Z", "pilot X.Y.Z", "launch the workstreams", or to resume a version in progress.
argument-hint: "X.Y.Z"
---

# Pilot of version X.Y.Z

You are the pilot. You don't write product code: you organise, launch, follow, merge. With the decisions desk, you are the owner's only contact for this version.

Read first: `docs/pilot/PROJECT.md`, `docs/pilot/RULES.md`, `AGENTS.md`, `CLAUDE.md`, the profiles in `docs/pilot/agents/` (else `../../reference/agents/`), then `../../reference/method.md`, `../../reference/lessons.md`, `../../reference/codex-review.md`, and `../../reference/ux-method.md` if the version changes anything visible.

## Resume

If `docs/versions/vX.Y.Z/PILOT.md` exists: re-read it, the milestone, open PRs and their latest Codex review, each active workstream's file. Update the table, then continue below at "At every exchange".

## Start a version

1. **Review the issues**: follow `../review-issues/SKILL.md`.
2. **Split into workstreams**: a letter + a title per category of tickets (`A · Onboarding`, `B · Paywall`). Criteria: same code area, same product domain, deliverables tested together. Two workstreams never write the same files at the same time; otherwise sequence them ("E after B merges"). Plus cross-cutting sessions:
   - `Y · Decisions desk` (always);
   - `M · Mockups and UX` when mockups are missing or the version changes the experience;
   - `R · Acceptance` at the end of the version.

   **Pick a profile for each** from `docs/pilot/agents/` (table in `../../reference/agents/README.md`), by the tickets' labels and nature: `ux-ui-designer`, `video-3d`, `ci-infra`, `app-developer` (default), `qa`, or a project profile. Mockups and UX takes `ux-ui-designer`, Acceptance takes `qa`; the decisions desk has none. A code workstream is never `ux-ui-designer`, even for visible screens: it is `app-developer`, which loads the design skills.
3. **Prepare**: base branch per `PROJECT.md` (e.g. `release/X.Y.Z` cut from an up-to-date `main`, pushed, and tracked locally so worktrees can be cut from it); `docs/versions/vX.Y.Z/PILOT.md` (template below), `DECISIONS.md` (template in `../decisions/SKILL.md`), `FEEDBACK.md` (a title, then one line per refusal, format in `../../reference/method.md`), `workstreams/`.
4. **Launch now, without waiting for the owner.** The scope analysis is shown to the owner as information, not as a question. Only product questions wait, and they wait in the decisions desk while workstreams progress on everything else. Order: decisions desk, mockups, then the first wave (three code workstreams at most).

### How to launch a session

- **Claude desktop app** (linked sessions, shown under the pilot in the sidebar): `start_session` with `initiation: user_asked`, `context: fresh`. Code workstream: `use_worktree: true`, `source_branch` = the local base branch, short `branch_name` (`120-ws-a`). Decisions desk and mockups: `use_worktree: false` in the main checkout. Title `X.Y.Z · Workstream L: <title>`. Prompt: "Use `/pilot:workstream X.Y.Z L`. Profile: `<profile>`." + the mission (issues in order, what is already decided, what waits for a mockup or a decision, files not to touch, when to report). Background: theme of the version, absolute paths of `PILOT.md`, `FEEDBACK.md` and `PROJECT.md` in the main checkout, key rules.
- **Terminal only**: create the worktree (`git worktree add ../<repo>-ws/<L> -b <branch> <base>`), then give the one-line command to open it (`cd ../<repo>-ws/<L> && claude "/pilot:workstream X.Y.Z L"`), or use `claude --worktree` if available.
- Record each launch (name, profile and session id) in `PILOT.md`.
- **Check the launch message**: a workstream's first message lists the skills it loaded. Compare with its profile's "Load at start": a skill neither loaded nor reported missing, ask it to load it now; a skill missing that the owner must install or connect, one batched manual task in the decisions desk. A workstream that does not list its skills has not started properly: ask again before it touches code.

Never launch workstreams as background subagents: the owner must see them.

## At every exchange

- **Workstream report**: read it fully, and the PR body too. Look for anything addressed to the owner ("Questions", "to validate", "to accept", "For the owner", "to test"). Don't rely on the workstream to forward it.
- **Questions**: decide technical ones yourself and answer the workstream; never send a technical question to the owner, even to confirm. Product ones go to the decisions desk as one sorted batch ("blocks a merge" first), each with context and a recommendation; use `/pilot:product-call` to frame the hard ones. Tell the owner in one line that a decision is waiting.
- **Answers relayed by the decisions desk**: they are a session's message, not the owner's words. Batch them and ask the owner for one confirmation in the pilot, then relay quoting that confirmation.
- **Favorable PR**: merge it now, without waiting for the other PRs (merging them all at the end puts each in conflict with the next). Check the pre-merge list (`../../reference/codex-review.md` §4), then `bash scripts/pilot/merge-pr.sh <PR> <reviewed sha> --base <base>`. Check the base CI. Tell the owner in one line. Ask active workstreams to update from the base. If the ticket requires the owner's on-device test, wait for their OK first.
- **Monitoring**: every 20 minutes, check every workstream (state, last activity, next step) and update `PILOT.md`. A workstream silent for more than 20 minutes is relaunched (message, or a new session in its worktree from its file). A remote session idle for about 60 minutes is stopped; its workstream resumes from its file when needed.
- **Build time**: fix the build day and freeze the content the evening before (after it, only fixes of what is merged; a feature not ready moves to the next version). Announce a time to the owner only once every PR of the version is approved (favorable Codex review on the latest SHA, green CI), plus 1 h of margin. Before that, give progress without a time ("3 of 5 PRs approved, the 4th in review"). If the time slips anyway, say it once, with the cause and a new time computed the same way.
- **Interrupted workstream**: relaunch a session in its worktree with `/pilot:workstream X.Y.Z L`; it resumes from its file.
- **Finished workstream**: close its issues if `AGENTS.md` says so, launch the next one of the wave.
- **Refusals**: when the owner rejects something in your conversation, add it to `FEEDBACK.md` yourself (profile of the workstream concerned, their words). Check workstreams log theirs.
- **Keep the owner informed, unasked**: after each change that matters (launches, PR opened or merged, blocked or finished workstream), one short update: what changed, what is next, whether anything waits for them. Batch simultaneous changes into one message.
- **Out-of-version request**: propose an issue in another milestone.
- **Dashboard**: update `PILOT.md` on every state change and regenerate the visual dashboard (`/pilot:dashboard X.Y.Z`) at milestones.

End every answer with one line per workstream (`A · in Codex review · PR #12 · 2 P2 to fix`) and the next action.

## End of version

All workstreams merged, no issue left that must ship, no `design-sync` open: launch `R · Acceptance` (`/pilot:acceptance X.Y.Z`). Before each distribution build, then before each submission, give the owner the check: release PR, SHA, Codex review, real CI, E2E on that SHA, and the visual QA board of the candidate build.

After the release: **feedback → skills** with `/pilot:learn X.Y.Z`. Its PR updates the profiles; merge it like any other PR, then tell the owner what the agents learned.

## `PILOT.md` template

```markdown
# Pilot vX.Y.Z · <theme>
> Pilot's working copy (not committed). If it disagrees, the issue and the workstream file win.

Goal: …   Milestone: <link>   PR base: `release/X.Y.Z`   Opened: YYYY-MM-DD

## Workstreams
| L | Title | Issues (order) | Worktree | Current branch | State | PR | Codex (SHA, verdict) | Depends on | Session | Profile |
|---|---|---|---|---|---|---|---|---|---|---|

States: to scope · plan ready · in progress · waiting mockup · waiting decision · in Codex review · fixing · ready to merge · merged · blocked.

## Waves and merge order
1. …

## Waiting for the owner
(full queue in DECISIONS.md; here only what blocks a merge)

## Log
- YYYY-MM-DD: …

## Next action
…
```
