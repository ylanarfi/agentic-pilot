# Cadence: ship fast without letting fixed bugs come back

Where the time of a version goes, and the rules that cut it. Read with `method.md` and `codex-review.md`. When speed and safety disagree, §3 ("what always stays") wins.

## 1. Measure first

At the end of each version the pilot measures, from the GitHub history and the Codex sessions:

| Number | How |
|---|---|
| Merges of the base into PR branches | commits whose headline starts with `Merge branch 'main'` or `Merge remote-tracking branch 'origin/main'`, divided by merged PRs |
| CI runs per PR, median duration, red and cancelled runs | `gh run list --created ">=<start>" --json event,conclusion,createdAt,updatedAt` |
| Codex passes per PR | review sessions of the version divided by merged PRs |
| Hours from PR open to merge | `gh pr list --state merged --json createdAt,mergedAt` |
| CI minutes billed | sum of each job's duration rounded up to the minute (`gh run view <id> --json jobs`) |

A rule that does not move one of these numbers is removed. The measurement goes into the version's receipt.

What the first measurement showed (one mobile app, six days, 126 merged PRs): 39 % of the commits were merges of the base, 5.6 CI runs and about 4 Codex passes per PR, 4.4 h from open to merge, and the whole CI bill came from the number of runs, not from slow tests (8 minutes a run). The time goes into the loops around the tests: update the branch, CI again, Codex again.

## 2. Rules

### No "branch must be up to date"
- Branch protection does not require an up-to-date branch (`required_status_checks.strict: false`). The `pull_request` run already tests the head merged with the base at its last push.
- Merge the base into a PR only when GitHub reports a conflict, never "to be current".
- The safety net: every push to the base whose tree was not proven tested runs the full CI, and the pilot checks the base CI after each merge (`codex-review.md` §5). A red base is fixed first, in its own PR.

### Codex: one blocking review, not a loop
- **P0 and P1 block the merge.** A P2 is fixed in the PR when it takes under 15 minutes, otherwise it becomes a follow-up issue linked to the PR. P3 is never handled in the PR.
- **Two passes at most.** The second pass reads only the diff since the reviewed SHA and blocks only on a P0 or P1 that the fixes introduced or left open. After two passes the pilot decides: merge, or split the PR.
- Updating the branch without a conflict needs no new pass; the pilot re-runs only when a conflict resolution changed files of the PR.
- Design-only PRs (mockups, design texts, no code): no code review; the design second opinion is enough.

### Small PRs
- One ticket, one PR, at most ~400 changed lines of code (excluding images, videos and mockups).
- A PR that touches shared code says so in its title: it is the one that costs the most CI.

### Targeted CI
- Each job runs only when the PR touches what it tests. For shared code, decide from the import graph of each job's entry points, and keep a test that walks that graph and fails if a rule forgets a job. A path filter written by hand drifts; a test on the graph does not.
- Data that a job only compiles (design tokens, app texts for the website) can skip that job's slow tests when a fast build job compiles it on every PR; keep a test that proves the slow tests do not read it (no style or snapshot assertions).
- Cancel superseded runs (`concurrency` with `cancel-in-progress` on pull requests).

## 3. What always stays

- **One regression test per bug the owner finds.** Every bug the owner finds while using the app gets an issue labelled `owner-bug`, and its PR adds a test that failed before the fix: a unit test when possible, E2E only when the bug lives in a journey. The test name carries the issue number and stays blocking forever; it is removed only with the owner's approval.
- **The fast checks on every PR**: types, lint, translations, format, unit tests, builds. A few minutes.
- **The critical journeys before every build**: first launch to account and paywall, the core loop of the app, offline, purchase restore, plus every `owner-bug` E2E.
- **The visual QA sheet before every build** (`acceptance` skill).

## 4. What no longer blocks a PR

- The full E2E batch on every PR: a PR runs only the critical-journey E2E it touches. The rest runs once, on the build candidate.
- Screenshots in every language on every device for every PR: one screenshot in the main language on a standard phone; the rest goes to the QA sheet before the build.

## 5. CI bill

- Private repositories pay per minute past the included quota, and each job is rounded up to the minute: tiny jobs (classifiers, verdicts) cost a full minute each run.
- Cut the number of runs first (§2), then the jobs per run (targeted CI).
- To reach zero: a self-hosted runner on the team's always-on machine (free on private repositories). Install it after a release, never during a build, with one runner per machine and the machine-load rules of the project.
