# agentic-pilot

**English** · [Français](README.fr.md)

A development method for AI coding agents that ships a version of a mobile app or a website the way a small product team would: one **pilot** session plans and merges, **workstream** sessions build in parallel as specialised agents in their own git worktrees, **mockups are validated on animated previews** before any code, **Codex reviews every pull request** until it is favorable, and an **acceptance** pass proves the build before it reaches users.

You stay the product owner. You make product calls and approve irreversible steps; the agents do everything else.

It is packaged as a Claude Code plugin, where every part works today. The skills are plain `SKILL.md` files in the open [Agent Skills](https://agentskills.io) format, so other agents that read that format can use them too (see [Other agents](#other-agents)).

> Works for any stack (React Native / Expo, native iOS and Android, Flutter, web apps, static sites). Project specifics live in one file in your repository, `docs/pilot/PROJECT.md`.

## Why

Asking one AI session to "build version 1.4" falls apart quickly: context runs out, decisions get lost in PR bodies, reviews are skipped, and "it should work" replaces evidence. This method is what was left after shipping several production mobile apps with Claude Code and paying for each mistake once. Every rule in [`lessons.md`](plugins/pilot/reference/lessons.md) comes from a real incident.

## How it works

```
Issues ─▶ Review issues ─▶ Workstreams (≤ 3 in parallel, one worktree each)
            │                   │
            │                   ├─ design gate: no visible change without a validated mockup
            │                   ├─ scope ─▶ build ─▶ verify ─▶ PR
            │                   └─ Codex review ⇄ fixes, until favorable on the latest SHA
            │
            └─ Decisions desk: one product question at a time, with a recommendation
                                │
Pilot merges (reviewed SHA, green CI) ─▶ Acceptance (E2E + QA + production-like pass)
   ─▶ build ─▶ beta ─▶ your OK ─▶ submit / deploy ─▶ frictions feed the next version
```

| Role | Who | Does |
|---|---|---|
| Owner | you | product decisions, mockup validation, on-device tests, approvals |
| Pilot | one Claude Code session per version | reviews the issues, splits the work, launches workstreams, merges |
| Workstreams | one linked session per category of tickets | scope, build, test, open the PR, run and fix the Codex review |
| Decisions desk | linked session | puts one decision at a time in front of you |
| Mockups and UX | linked session | journey audits, mockups, animated previews |
| Codex | CLI, read-only | reviews every PR against `AGENTS.md`, findings P0–P3 |

Read the full method in [`reference/method.md`](plugins/pilot/reference/method.md).

## Skills

| Skill | Use it to |
|---|---|
| `/pilot:setup` | install the method in a repository (PROJECT.md, RULES.md, AGENTS.md, PR template, labels, scripts) |
| `/pilot:start X.Y.Z` | open or resume the pilot of a version |
| `/pilot:review-issues X.Y.Z` | read every issue of a milestone and produce the scope analysis |
| `/pilot:workstream X.Y.Z L` | work as workstream L, ticket by ticket |
| `/pilot:scope #n` | plan an issue and pass the design gate |
| `/pilot:build #n` | build an issue, identical to the mockups |
| `/pilot:verify #n` | prove it works before the PR |
| `/pilot:deliver #n` | open the PR with its evidence |
| `/pilot:fix-review <PR>` | run the Codex review loop until favorable |
| `/pilot:decisions X.Y.Z` | run your decisions desk |
| `/pilot:product-call` | frame a product decision, or rank the next version |
| `/pilot:mockups X.Y.Z` | mockups, animated previews, design PRs |
| `/pilot:ux-audit` | audit the key journeys against best-in-class references |
| `/pilot:acceptance X.Y.Z` | acceptance, build, beta, submission, release |
| `/pilot:dashboard X.Y.Z` | generate the animated version dashboard from GitHub, or publish it on GitHub Pages |
| `/pilot:catch-up` | get back up to speed in a repository |

## Requirements

- [Claude Code](https://code.claude.com). The Claude desktop app is recommended: workstreams appear as linked sessions in the sidebar, so you can follow each one.
- [GitHub CLI](https://cli.github.com), authenticated (`gh auth status`). Issues, milestones and PRs live on GitHub.
- [Codex CLI](https://github.com/openai/codex), the reviewer.
- Node.js 18 or later, for the dashboard.
- Your project's own E2E tool (Maestro, Detox, Playwright…) and simulators or browsers.

## Install

In Claude Code:

```
/plugin marketplace add ylanarfi/agentic-pilot
/plugin install pilot@agentic-pilot
```

Then, in your project:

```
/pilot:setup
/pilot:start 1.0.0
```

`setup` reads your repository, fills what it can deduce and asks you only for what it cannot (your product compass, platforms, languages, where your mockups live). It opens a PR with the files it creates.

## Other agents

The method was built and tested with Claude Code as the builder and Codex CLI as the reviewer. Agents that read the [Agent Skills](https://agentskills.io) format, such as Codex CLI, OpenCode, Hermes or OpenClaw, can load the skills too, but this has not been tested yet:

- Copy the folders in `plugins/pilot/skills/` into your agent's skills folder and call them by name (`start`, `workstream`…) instead of `/pilot:start`.
- Where a skill starts a linked session for a workstream, open a separate agent session yourself in that workstream's git worktree and give it the brief the pilot wrote.
- Where a skill mentions `CLAUDE.md`, use your agent's instructions file (often `AGENTS.md`).

Reports and pull requests that make it work well on another agent are very welcome.

## Adapting it

Everything project-specific goes in `docs/pilot/PROJECT.md`: branches, merge mode, commands, devices, services, release ritual. Your standing rules go in `docs/pilot/RULES.md`, with their date and your exact words. The skills themselves stay generic; if you find yourself editing one for your project, the adapter is probably missing a field (open an issue).

## Safety

- Nothing irreversible without your explicit approval in the conversation: production data, store submission, publishing, tags and releases, developer-portal changes.
- Merges go only through `scripts/pilot/merge-pr.sh`, which refuses unless the PR head is exactly the SHA Codex reviewed and every check is green.
- Codex runs read-only in a detached worktree.

## Contributing

Lessons from your own incidents are the most valuable contribution. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © Ylan Arfi
