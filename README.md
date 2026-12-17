# agentic-pilot

**English** · [Français](README.fr.md)

A development method for AI coding agents that ships a version of a mobile app or a website the way a small product team would: one **pilot** session plans and merges, **workstream** sessions build in parallel as specialised agents in their own git worktrees, **mockups are validated on animated previews** before any code, **Codex reviews every pull request** until it is favorable, and an **acceptance** pass proves the build before it reaches users.

You stay the product owner. You make product calls, click what only you can authorize on your screen, and approve irreversible steps; the agents decide everything technical among themselves and keep you informed without being asked.

Each workstream starts as a **specialist** (UX/UI designer, video and 3D, CI and infrastructure, app developer, QA) with its own skills, and gets better with every version: each refusal from you or from the reviewer becomes a rule in that role's profile.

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
Pilot merges (reviewed SHA, green CI) ─▶ Acceptance (functional E2E + QA sheet + production-like pass)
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

### Governance

- **Everything technical is decided between agents**: a workstream proposes, the pilot decides, Codex reviews, and the pilot arbitrates a disagreement with evidence. None of it reaches you.
- **You are asked only for** product decisions and the authorization clicks only you can make on your screen (signing in, a permission prompt, connecting an account, a payment, a test on your device), plus your explicit OK for irreversible steps.
- **The pilot informs you without being asked**: one short update at each change that matters (workstreams launched, PR opened or merged, something blocked, a version milestone).

## Agents that learn

```
Pilot picks a profile ─▶ workstream loads its skills ─▶ first message lists them
        ▲                                                        │
        │                                                        ▼
  PR updates the profiles ◀─ /pilot:learn ◀─ FEEDBACK.md ◀─ every refusal (you, Codex, acceptance)
```

1. **Profiles by role.** [`reference/agents/`](plugins/pilot/reference/agents/README.md) holds five base profiles: UX/UI designer, video and 3D, CI and infrastructure, app developer, QA. Each says which skills to load at start (for the UX/UI designer: an Apple-style design skill, a design-quality skill such as Impeccable, accessibility review, a reference library such as Mobbin), what the role produces and what it never does. `/pilot:setup` copies them to `docs/pilot/agents/` in your repository and names the skills you actually have installed. The pilot picks a profile for each workstream instead of launching a generic agent.
2. **Proof at launch.** A workstream's first message lists the skills it loaded, the ones missing with their fallback, and how many learned rules it read. The pilot checks it against the profile before any code; the PR repeats it under "Skills used".
3. **Feedback → skills.** Every refusal (a mockup you reject, a Codex P0–P2 that gets fixed, a bug found in acceptance) is logged in the version's `FEEDBACK.md`. At the end of the version, `/pilot:learn` turns each reusable one into a rule in the role's profile, **with the example that caused it**, and opens one PR that updates the profiles. Codex then checks the next PRs against those rules.

## Models by task

Only the work that decides quality runs on the expensive models. The pilot routes each task to the cheapest model that does it well, like a router would, and moves it up as soon as that model struggles:

| Tier | Claude Code | Codex CLI | Runs |
|---|---|---|---|
| Strong | Opus 5.5, or Fable 5.2 for the hardest tasks | GPT-6.3 Astra | code workstreams, mockups and UX, the Codex review of every PR |
| Standard | Sonnet 5.5 | GPT-6.2 Sol | the pilot, the decisions desk, acceptance, running tests |
| Light | Haiku 5.5 | GPT-6 Luna | code searches, logs, quick questions, status lines, the dashboard |

Each session is launched on its profile's tier and hands its lookups to two plugin subagents, `scout` (light, read-only) and `runner` (standard, runs the checks and reports only the failures). A task that fails twice or gets something wrong on a smaller model moves up a tier, and `/pilot:learn` adjusts a role's tier from those escalations. Product code, merges and reviews never move down to save tokens. Details in [`reference/model-routing.md`](plugins/pilot/reference/model-routing.md); your project can change any of it in `docs/pilot/PROJECT.md`.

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
| `/pilot:learn X.Y.Z` | turn the version's refusals into rules in the agent profiles (end of version) |
| `/pilot:dashboard X.Y.Z` | generate the animated version dashboard from GitHub, or publish it on GitHub Pages |
| `/pilot:disk-cleanup` | check free disk space and remove what is regenerable and unused, through the cheapest model |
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

Everything project-specific goes in `docs/pilot/PROJECT.md`: branches, merge mode, commands, devices, services, release ritual. Your standing rules go in `docs/pilot/RULES.md`, with their date and your exact words. Your agents' profiles, and the rules they learned, go in `docs/pilot/agents/`; add your own profile (copywriter, data…) with the same sections. The skills themselves stay generic; if you find yourself editing one for your project, the adapter is probably missing a field (open an issue).

## Safety

- Nothing irreversible without your explicit approval in the conversation: production data, store submission, publishing, tags and releases, developer-portal changes.
- Merges go only through `scripts/pilot/merge-pr.sh`, which refuses unless the PR head is exactly the SHA Codex reviewed and every check is green.
- Codex runs read-only in a detached worktree.

## Contributing

Lessons from your own incidents are the most valuable contribution. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © Ylan Arfi
