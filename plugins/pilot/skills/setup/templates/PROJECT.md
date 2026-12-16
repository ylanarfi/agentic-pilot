# Pilot · <project name>

> Read by the pilot and every workstream before acting. Keep it short and current.

## Product compass
<!-- 3 to 6 lines every change is checked against. Example:
- A first-time visitor understands in five seconds what this is for.
- Anyone understands at once what they can access and how.
- Native look and feel; nothing that reads as AI-made.
-->

## Repository and branches
- GitHub repository: owner/name
- Version PR base: `release/X.Y.Z` (cut from `main`) | `main`
- Cut ticket branches from: …
- Merge mode: merge | squash
- House rules: AGENTS.md (reviewer), CLAUDE.md (builder), docs/pilot/RULES.md (owner's standing rules)

## Platforms
<!-- e.g. iOS (iPhone, iPad), Android (phones, tablets, foldables), watch, website -->
- Tier 1 (checked on every visible change): …
- Tier 2 (checked at acceptance): …
- Languages: …

## Commands
| Need | Command |
|---|---|
| Install | … |
| Typecheck / lint / tests | … |
| Translations check | … |
| E2E (build + run) | … |
| E2E summary for a SHA | … |
| Preview / staging deploy | … |
| Distribution build | … |
| Submit / production deploy | … (only after the owner's explicit OK) |

## Devices
- Dedicated E2E simulator: …
- Android emulator: …
- Owner's devices: …

## Disk
- Simulator and emulator name prefix: … (for example `Acme `) · protected paths: … (inboxes, shared folders)
- Thresholds (free GB): watch 60 · alert 30 · critical 15 · cheap models: Claude `haiku` · Codex: … (the smallest model `codex` offers)

## Services
- Analytics: … · Payments: … · Database: … (production forbidden without the owner's OK) · Feature flags: …

## Design
- Live mockups: <design tool links>
- Frozen export in the repo: `design/` (updated only by `design` PRs)

## Docs tool (optional)
- Project page: … · Release log: … · Decisions: …

## Release ritual
Link to the repository's runbook.
