---
name: scope
description: Scope an issue before any code — design gate (every visible screen and state has a mockup), reuse of existing code, plan in the workstream file with files, data, flags, events, planned unit and E2E tests, risks and numbered questions. No branch, no code.
argument-hint: "#issue"
---

# Scope an issue

1. Read `CLAUDE.md`, `docs/pilot/PROJECT.md` (product compass), the issue with its comments (`gh issue view <n> --json title,body,comments`), and the related decisions.
2. **Design gate** (`../../reference/ux-method.md` §2): list the screens, states and components touched, for every platform concerned. For each, find the mockup in `design/` (look at the preview image, then the source). More than 8 screens: use a subagent.
   - Missing, or different from what the issue asks: **stop on that part**. Write the request ready to paste into the design tool (screen, what is missing, starting mockups, languages, platforms, states, reduced motion) and give it to the pilot. Don't plan the missing part; never invent it.
3. Look for what already exists in the code to reuse (components, tokens, hooks, helpers).
4. Write the plan in the workstream file (`../workstream/SKILL.md` template): mockups, data and migrations, files, flags and remote config, analytics events, dependencies, unit tests and **E2E planned**, risks, numbered questions.
5. Decide technical questions yourself and note the decision. Product questions go to the pilot.
6. No open product question: continue with `/pilot:build`. Otherwise report the plan in ten lines and the questions, and work on another part meanwhile.
