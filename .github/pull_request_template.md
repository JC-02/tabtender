<!-- Header, 3 lines at most: CI status badge · Type (Feature, Fix, Security, Performance, Refactor, Tests, CI/Build, Docs or Chore) and what it does in 8 words or fewer · Target branch · Related PRs (e.g. "Follow-up to #12"). -->

[![CI](https://github.com/JC-02/tabtender/actions/workflows/ci.yml/badge.svg?branch=BRANCH)](https://github.com/JC-02/tabtender/actions/workflows/ci.yml?query=branch%3ABRANCH)
**Type:** TYPE: WHAT IT DOES · **Target:** `main` · **Related:** none

### Overview

- **What:** <!-- What this PR does, in plain language. 1–3 paragraphs of at most 5 sentences each, scaled to the size of the PR. Reviewed for flow: easy to read aloud. -->
- **Why:** <!-- The purpose, looking forward: how it moves the product toward its vision. About the same length as What. -->
- **How:** <!-- A little more detail for reviewers and for later. Lists or tables of what was added, changed or removed, and which principles shaped the design. -->

### Preview and Impact

- **Preview:** <!-- For each change you can see, a before and after screenshot or recording, each with a one-phrase caption and 1–2 bullets saying what to look for. "No UI changes." when there are none. -->
- **Impact:** <!-- How the change affects each user group, as bullets or a table. Today that's one group: Users. -->

### Testing

<!-- 1–8 bullets, scaled to the PR: specs added and updated, by type (unit, integration, browser); coverage (lines, branches and functions as percentages, with the change versus main; it never drops); mutation score; functional testing (what was tried by hand or in the real browser, and the result). -->

-

### Code quality

<!-- A checklist for the reviewer or self-reviewer. Each ticked item gets a 1–2 sentence note on how this PR meets it. -->

- [ ] **Test-first:** every behaviour started as a failing test.
- [ ] **Coverage held:** 100% lines, branches and functions; no drop versus `main`.
- [ ] **DRY:** each rule or piece of logic lives in one place.
- [ ] **KISS:** the simplest design that works; nothing clever left unexplained.
- [ ] **YAGNI:** nothing built for a need we don't have yet.
- [ ] **SOLID:** one job per module; new providers and browsers are added as adapters, not by editing the core; ports stay small; the core depends on abstractions.
- [ ] **Modularity:** package and layer boundaries respected; the dependency rules pass.
- [ ] **Abstraction:** callers never see provider or browser details.
- [ ] **Patterns, not over-design:** every pattern used earns its place.
- [ ] **Project budgets:** privacy (no network requests of our own, nothing that changes the session's state), performance (in-tab code under 15 KB, no timers) and accessibility (contrast, reduced motion).
