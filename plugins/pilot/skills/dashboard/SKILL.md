---
name: dashboard
description: Generate the animated dashboard of a version — one self-contained HTML page built from GitHub (milestone issues, PRs, Codex verdict on the head SHA, checks) and from PILOT.md and DECISIONS.md (workstreams, what waits for the owner, log). Use with "/pilot:dashboard X.Y.Z", at every milestone of a version, or when the owner asks "where are we?".
argument-hint: "X.Y.Z"
model: haiku
---

# Version dashboard

A page the owner can open on any screen to see the version at a glance: progress ring, workstream cards, PRs with their Codex verdict and CI, open issues, what waits for them, and the last log entries. It reads GitHub and the version folder; it never writes to GitHub.

## Generate it

The script lives next to this skill, in `scripts/dashboard.mjs` (with its `dashboard.template.html`). Run it from inside the project repository, with the absolute path of this skill's folder (needs `node` ≥ 18 and an authenticated `gh`):

```bash
node <this skill's folder>/scripts/dashboard.mjs X.Y.Z
```

Options: `--site <dir>` (one page per open milestone, for a static host, as the web version does), `--out <file.html>` (default `docs/versions/vX.Y.Z/dashboard.html`), `--pilot <PILOT.md>` and `--decisions <DECISIONS.md>` when the working copies live elsewhere. The script prints the path of the page.

## Web version (GitHub Pages)

`/pilot:setup` can install `.github/workflows/pilot-dashboard.yml` and copy these scripts to `scripts/pilot/dashboard/`. The workflow runs `node scripts/pilot/dashboard/dashboard.mjs --site _site` every 30 minutes, on every push to the default branch, on issue and milestone changes, and on demand, then deploys to GitHub Pages: one page per open milestone `vX.Y.Z` at `/vX.Y.Z/`, the oldest open version at the root, with tabs to switch.

- GitHub data is at most 30 minutes old. Workstreams, "Waiting for you" and the log come from the committed `PILOT.md` and `DECISIONS.md`, so they change when the version folder is synced (`../../reference/method.md`).
- The workflow refuses to publish a private repository unless the repository variable `PILOT_DASHBOARD_PUBLIC` is `true`: on most plans a Pages site is public even when the repository is not.

## What it shows, and where it comes from

| Block | Source |
|---|---|
| Progress ring, counters | issues and PRs of the milestone `vX.Y.Z`; an issue counts as done when it is closed **or** when a merged PR into `release/X.Y.Z` closes it ("Closes #N", "Fixes #N", "Corrige #N"…), since GitHub only closes issues when a PR lands on the default branch |
| Waiting for you | `## Current` of `DECISIONS.md`, else `## Waiting for the owner` of `PILOT.md` |
| Workstream cards | the `## Workstreams` table of `PILOT.md` (columns L, Title, Issues, State, PR, Codex) |
| Pull requests | `gh pr list --search milestone:vX.Y.Z`, plus every PR based on `release/X.Y.Z` (set `PILOT_RELEASE_BRANCH_PREFIX` if release branches are named otherwise): Codex verdict (the latest review by or mentioning Codex, flagged "stale SHA" when it is not on the head; findings are the `P0`–`P2` items of the review, or its P0–P2 inline comments for Codex in GitHub), checks, size |
| Recent log | the last eight lines of `## Log` in `PILOT.md` |

French headings (`Chantiers`, `En cours`, `Journal`, `En attente`) and French file names (`PILOTE.md`, `DECISIONS-<owner>.md`) are read too.

It is a snapshot: the page does not refresh by itself. Locally, regenerate it at every state change; for a page that refreshes on its own, use the web version below.

## Show it to the owner

- Open it locally, or publish it as a private page (an Artifact in the Claude apps, a gist, the project's preview host) and give the link.
- **Keep it current, almost in real time**: it is what the owner watches. The pilot regenerates and republishes it on every state change (a workstream starts, blocks or finishes, a PR opens, is reviewed or merges, a decision waits, a build, a submission) and at least every 20 minutes while the version is building. Its "Updated" time stays visible; a page older than 20 minutes during a build is a fault to fix, not a detail.
- Before regenerating, make sure `PILOT.md` and `DECISIONS.md` say what is in progress, what is next, what is blocked and what waits for the owner: the page shows only what they say.
- The dashboard is **not evidence**: before a merge, a build or a submission, check the PR, SHA, review and CI themselves (`../../reference/codex-review.md` §4).

## Privacy

The page embeds issue and PR titles and the full text of `PILOT.md` and `DECISIONS.md`. Do not publish it publicly for a private repository.
