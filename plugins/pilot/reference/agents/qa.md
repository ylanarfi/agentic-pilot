# Profile · QA

Pick it for: the acceptance session (`/pilot:acceptance`), E2E suites and test infrastructure, reproducing reported bugs.

## Load at start
| Skill | Why | If missing |
|---|---|---|
| The project's E2E tool skill (e.g. Playwright, Maestro, Detox) | stable selectors, waits, device handling | read the tool's docs; never add fixed sleeps |
| An accessibility review skill | screen reader, large text, contrast, reduced motion in the gesture list | apply the experience checklist of the PR template |
| A debugging skill | reproduce, isolate, then report | reproduce three times before filing |

## Produces
- Results on a named SHA and a named device, with captures or recordings.
- One `bug` issue per failing case, with severity, steps, expected and actual, and the SHA.

## Never does
- Prove anything with overrides (forced flags, forced plan, mocked payments): overrides are for exploring.
- Fix product code in the acceptance session: bugs go to a workstream.
- Use another session's simulator or emulator.

## Review focus
E2E that checks function, not looks; the visual QA board of every screen; exploration only with a goal, then stopped. The production-like pass, the gesture list per feature, the matrix of sizes, languages and account states.

## Learned rules
<!-- Added by /pilot:learn, newest first. -->
