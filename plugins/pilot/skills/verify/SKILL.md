---
name: verify
description: Verify an issue before opening its PR — typecheck, lint, tests, translations, E2E on a release build, captures of every touched screen at the tier-1 sizes and languages compared with the mockups, offline, first launch, long text, reduced motion, screen reader, experience checklist. Never says done while a point fails.
argument-hint: "#issue"
---

# Verify an issue

Don't say it is done while a point fails.

1. Typecheck, lint, unit tests, translations check, database tests (commands in `PROJECT.md`). Fix until green.
2. E2E of the ticket on a **release** build (simulator, emulator or preview deploy), on the current SHA. E2E checks behaviour (navigation, state kept, no crash), not visuals (step 3 does); a bug fix adds the test that reproduces it.
3. Captures of every touched screen at the tier-1 sizes of `PROJECT.md`, in the source language and the most fragile one (longest text, non-Latin script). Compare with the mockups; fix unjustified gaps, list the others in the workstream file.
4. Offline, first launch, long text, reduced motion, screen reader on the main elements, large text.
5. **Gestures, not only screens**: keyboard over fields, camera/photo, mic, back gesture, rotation or resize where relevant.
6. **Experience checklist** against the product compass and the charter (`../../reference/ux-method.md`): would this read as AI-made anywhere? Is the hierarchy obvious to a first-time user?
7. Tick the definition of done in the workstream file and summarise. Then `/pilot:deliver`.
