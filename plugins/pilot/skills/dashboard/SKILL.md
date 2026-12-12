---
name: dashboard
description: Generate the animated dashboard of a version — one self-contained HTML page built from GitHub (milestone issues, PRs, Codex verdict on the head SHA, checks) and from PILOT.md and DECISIONS.md (workstreams, what waits for the owner, log). Use with "/pilot:dashboard X.Y.Z", at every milestone of a version, or when the owner asks "where are we?".
argument-hint: "X.Y.Z"
---

# Version dashboard

A page the owner can open on any screen to see the version at a glance: progress ring, workstream cards, PRs with their Codex verdict and CI, open issues, what waits for them, and the last log entries. It reads GitHub and the version folder; it never writes to GitHub.

## Generate it

The script lives next to this skill, in `scripts/dashboard.mjs` (with its `dashboard.template.html`). Run it from inside the project repository, with the absolute path of this skill's folder (needs `node` ≥ 18 and an authenticated `gh`):

```bash
node <this skill's folder>/scripts/dashboard.mjs X.Y.Z
```

Options: `--out <file.html>` (default `docs/versions/vX.Y.Z/dashboard.html`), `--pilot <PILOT.md>` and `--decisions <DECISIONS.md>` when the working copies live elsewhere. The script prints the path of the page.

## What it shows, and where it comes from

| Block | Source |
|---|---|
| Progress ring, counters | issues and PRs of the milestone `vX.Y.Z` |
| Waiting for you | `## Current` of `DECISIONS.md`, else `## Waiting for the owner` of `PILOT.md` |
| Workstream cards | the `## Workstreams` table of `PILOT.md` (columns L, Title, Issues, State, PR, Codex) |
| Pull requests | `gh pr list --search milestone:vX.Y.Z`: Codex verdict (the latest review that mentions Codex, flagged "stale SHA" when it is not on the head), checks, size |
| Recent log | the last eight lines of `## Log` in `PILOT.md` |

French headings (`Chantiers`, `En cours`, `Journal`, `En attente`) are read too.

## Show it to the owner

- Open it locally, or publish it as a private page (an Artifact in the Claude apps, a gist, the project's preview host) and give the link.
- Regenerate it on every state change that matters to the owner: a merge, a decision waiting, a build, a submission. It is a snapshot, not live.
- The dashboard is **not evidence**: before a merge, a build or a submission, check the PR, SHA, review and CI themselves (`../../reference/codex-review.md` §4).

## Privacy

The page embeds issue and PR titles and the full text of `PILOT.md` and `DECISIONS.md`. Do not publish it publicly for a private repository.
