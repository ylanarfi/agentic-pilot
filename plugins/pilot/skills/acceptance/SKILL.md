---
name: acceptance
description: Run the acceptance and release of a version once every workstream is merged — freeze the candidate SHA, E2E and interactive QA on that SHA, a production-like pass with real services, owner's manual cases, bugs as issues, pre-build check, build, beta (TestFlight / Play internal / staging), pre-submit check, submission or production deploy only with the owner's explicit OK, release ritual. Use with "/pilot:acceptance X.Y.Z".
argument-hint: "X.Y.Z"
---

# Acceptance and release

A linked session `X.Y.Z · Acceptance`, with the `qa` profile (load it and list its skills in your first message, as in `../workstream/SKILL.md`), launched by the pilot when every code workstream is merged. It proves the candidate works, then prepares the build and the release. Exact commands are in `docs/pilot/PROJECT.md`. Read the "Acceptance" lessons in `../../reference/lessons.md` first.

## 1. Freeze the candidate

- **Content freeze the day before the build**: from then on, only fixes enter. Anything not merged moves to the next version.
- Base up to date, every PR of the version merged, no `design-sync` open.
- Version bump in the files the build actually reads, in a small PR reviewed by Codex.
- **Candidate SHA** = the commit that will be built. Record it in `PILOT.md`.
- Release PR (e.g. `release/X.Y.Z` → `main`) opened with labels and milestone.

## 2. Test the candidate SHA

- **Cases**: a fixed-format list `e2e/acceptance/vX.Y.Z.md` (id, case, platform, mode Auto/QA/Manual, severity if failing). Each workstream adds its cases in the PR that makes them testable.
- **E2E (Auto)**: clean tree, release build of the candidate SHA, every journey of the version plus regression. A run on another SHA or a dirty tree is not evidence. E2E proves the journey **works** (right screen reached, action has its effect, expected state shown); it never judges appearance. Stable selectors first; a vision step only to confirm which screen is shown. One short journey per feature rather than one long test.
- **Visual QA board** (mandatory before any beta build): one capture of every screen of the candidate build, in journey order (full onboarding, every tab, the headline flow end to end, settings, empty/offline states, paywall), on a standard and a small device, in the source language and one long language. A **second look** (the reviewer in image mode, or the pilot) checks it against the mockups with a list: clipped or overlapping text, old or placeholder assets, inconsistent progress indicators, wrong backgrounds, artifacts on characters. The board is published and sent to the owner **before** the beta build; each defect is fixed or explicitly deferred by the owner with an issue. Each PR only looks at its own screens: the board is the only place the whole app is seen.
- **Exploration** (e.g. Argent): only for a bug E2E or unit tests cannot reproduce, or an exploratory pass the pilot plans on one journey (e.g. onboarding, motion smoothness). Write its goal first; at the end, note findings, file issues, stop the tool and your own devices. Never leave it running between tasks, never use it as routine verification.
- **Production-like pass** (mandatory before any beta build): signed build, real services (analytics, payments in sandbox, server), **no overrides**, a recorded end-to-end journey (fresh install, sandbox purchase, the headline feature from a cold start), and the gesture list per feature (keyboard, photo, mic, large text, screen reader). Check every feature flag of the version exists in the flag service with the planned state.
- **Manual cases** for the owner (sandbox payment, real device, notifications, wearables): a short list, each with what they should see; ideally a checklist page they can tick from their phone.
- **Real beginners**: when the version changes the experience, two or three people from the target audience try the build; note where they hesitate.
- **Failure**: one `bug` issue per case (milestone of the version) with its severity, and one line in the version's `FEEDBACK.md` in the main checkout (absolute path from the pilot) with the profile of the workstream that built it; fixed by a workstream (PR, Codex, merge); a fix is merged only after the case is replayed on the PR's SHA in a real build; new candidate SHA; redo what was touched.

## 3. Pre-build check (to the owner, by the pilot)

Release PR, candidate SHA, Codex review and its SHA, real CI (`gh pr checks`), E2E on that SHA, visual QA board (sent to the owner), production-like pass, open bugs. If anything is missing, say it **before** the command. Then build with the `PROJECT.md` command; never auto-submit from a build.

## 4. Beta

- Mobile: production build → TestFlight internal group / Play internal track; check the build carries the right SHA. Web: preview or staging deploy of the candidate SHA.
- The owner runs their usual tests. Note feedback; bug → back to step 2.

## 5. Pre-submit check, then submission or production deploy

Same check as before the build, plus build numbers, release notes in every language, the owner's test feedback. **Only after the owner's explicit OK on the version and the SHA**, one platform at a time. Distinguish: build, beta upload, submission for review, approval, actual release. Record each event only with its evidence.

## 6. After release

The project's release ritual (`PROJECT.md`): merge to `main`, release receipt, tag on the built commit and GitHub Release (after the owner's OK on the SHA), README, version page in the docs tool, milestone closed. Then collect store reviews, support messages and analytics: the **top three frictions** go to the next version's milestone (`/pilot:product-call` to rank them). Then the pilot runs **feedback → skills** (`/pilot:learn X.Y.Z`).
