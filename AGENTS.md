# Tabtender: guide for people and agents

Read this before changing anything. Where a tool's default disagrees with it (auto-named branches, AI attribution lines), this file wins.

## Product vision

Air traffic control for cloud coding agents: every session tab says what it is and whether it needs you, and one panel per window shows them all. It starts with Claude Code in Chrome; each provider and browser is a plug-in piece from day one. It stays light, private and read-only.

## Rules that must never be broken

- No network requests of our own.
- Never call `mark_read` or change state.
- No data leaves the browser.
- In-tab code under 15 KB with no timers.
- Everything per window.
- Grouping only suggested.
- No provider names or logos in our branding.

## Layers

Ports and adapters (hexagonal architecture), mapped onto model, view and controller. `pnpm arch` (dependency-cruiser, `.dependency-cruiser.cjs`) enforces the imports.

| Layer        | Role             | Contains                                                                          | Rule                                                     |
| ------------ | ---------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Domain       | Model            | Session record, status types, rules engine, unread policy                         | Pure functions; no browser APIs or I/O                   |
| Ports        | Contracts        | `ProviderAdapter`, `TabPresenter`, `SessionStore`, `MessageBus`, `Badge`, `Clock` | Domain and application depend only on these              |
| Application  | Controller       | `StatusTracker` (tab), `SessionRegistry` and `AttentionService` (background)      | Coordinates domain and ports; no direct `chrome.*` calls |
| Adapters     | Plumbing         | `provider-claude-code`, Chrome implementations of the ports                       | The only code that knows claude.ai or Chrome             |
| Views        | View             | Favicon renderer; later the side panel components                                 | Presentation only                                        |
| Entry points | Composition root | Wire real adapters into controllers                                               | Thin humble objects, almost no logic                     |

Allowed imports, as checked today:

- `packages/core/src/domain` imports only other domain files.
- `packages/core/src/ports` imports only domain and ports.
- `packages/core` uses no npm packages or Node built-ins, and never imports a provider or the extension app.
- A provider package imports only `@tabtender/core` and its own files, never another provider or the extension app.
- No circular imports anywhere.
- Code under `packages/*/src` and `apps/extension/src` uses no Node built-ins (it runs in the browser); tests may.
- Only tests import the in-memory port fakes (`@tabtender/core/testing`).

## Commands

| Command          | What it does                                                                                             |
| ---------------- | -------------------------------------------------------------------------------------------------------- |
| `pnpm install`   | Installs dependencies, turns on the git hooks (`core.hooksPath` = `.githooks`) and generates WXT's types |
| `pnpm dev`       | Runs the extension in development mode with live rebuilds                                                |
| `pnpm build`     | Builds the extension into `apps/extension/.output/chrome-mv3`                                            |
| `pnpm zip`       | Packages the built extension for the Chrome Web Store                                                    |
| `pnpm lint`      | Lint and format check (Biome); `pnpm format` fixes what it can                                           |
| `pnpm typecheck` | Strict TypeScript check of every package                                                                 |
| `pnpm arch`      | Layer and import rules (dependency-cruiser)                                                              |
| `pnpm test`      | Unit and integration tests with coverage; fails below 100%                                               |
| `pnpm test:e2e`  | Builds the extension and runs the Playwright browser tests with it loaded                                |
| `pnpm mutation`  | Stryker mutation testing on `packages/core`; fails below the minimum score                               |

CI runs each of these as its own job: `lint`, `types`, `architecture`, `unit` (uploads coverage to Codecov), `e2e` and `mutation` (only when `packages/core` or `stryker.config.json` changes).

## Adapter rules

- All knowledge of a provider's pages lives in its provider package: URL patterns, element markers, text strings, endpoint paths and field mapping. Nothing else names them.
- Every rule change needs a fixture: a new or changed status rule comes with the captured page or session data that shows it, and a test against that fixture.
- Never guess a state that hasn't been captured: show Unknown until a fixture exists.

See `packages/provider-claude-code/AGENTS.md` for how a provider package is built.

## Design rules

- Colours only through CSS variables. A favicon is a self-contained SVG data URL that can't read our stylesheet, so its colours are CSS variables declared inside the SVG (ADR 0009).
- Contrast: text at least 4.5:1, icon symbols at least 3:1.
- Shapes carry meaning, so every status reads without colour.
- Light and dark themes are both checked.

## How to capture a fixture

1. Reproduce the state in a real session on the provider's site, in English.
2. In DevTools, record the session pane as a page snapshot: the markers present, the non-empty live-region texts in order, the button and status labels, and whether Stop was clicked this turn. The provider's read-only snippet does this (for Claude Code, `packages/provider-claude-code/devtools/page-snapshot.js`); set `stopClicked` yourself if you pressed Stop. For session data, copy the response the page itself loaded from the Network panel (never make a request of your own).
3. Replace chat text, titles, ids, status lines, costs and prompts with placeholders such as `<title>`. Keep field names and status-relevant values exact.
4. Save it under the provider's `fixtures/page/` or `fixtures/session-data/` with `description`, `capturedOn`, `source` and `expected`, following `fixtures/README.md`.
5. Add the test that uses it in the same pull request.

The snippets only read the page: they make no requests and change nothing.

## When to write a decision record

Write one in `docs/adr/` (copy `template.md`, take the next number, add it to the index) in the same pull request when a change:

- picks or replaces a tool, framework or library;
- adds or changes a port, a domain type other code depends on, or a message contract;
- changes the layers or the import rules;
- changes a project budget, the privacy guarantees or the permissions requested;
- reverses or narrows an earlier record (mark that one "Superseded by NNNN").

Small choices inside one module don't need one.

## Working rules

These rules apply to everyone working on Tabtender, people and AI agents alike. They are copied into the repo's `AGENTS.md`, and a condensed version is loaded into every Claude Code session in the CC Orchestrator environment. Where a tool's default disagrees with them (auto-named branches, AI attribution lines), these rules win.

**Project:** Tabtender · **Repo:** `JC-02/tabtender` (public, MIT) · **Flow:** working branch → test and self-review → PR opened by a person → CI and review → merged by a person.

### 1. Branches

- `main` is never worked on directly. Every code, test, docs or config change happens on a working branch, including the foundations.
- Branch names are lowercase letters and digits joined by hyphens, at most 6 words: `^[a-z0-9]+(-[a-z0-9]+){0,5}$`. No slashes, spaces or other characters.
- No `claude` prefix and no auto-assigned names. A session that starts on an auto-assigned branch moves to the chosen name before its first commit and never pushes the auto branch.
- A name says plainly what the branch is for, in terms a newcomer to the repo understands (e.g. `status-favicon-renderer`). It never refers to an agent's session, plan or anything outside the repo.
- The name reflects the branch's purpose until its PR is merged.
- Before the first commit or push, the agent suggests 3–4 names and the user picks one.

### 2. Commits, pushes and merges

- Author and committer are always **JC-02**, using JC-02's GitHub noreply email (the repo is public, so personal email stays out of history).
- No AI author, co-author or trailer (`Co-Authored-By`, `Claude-Session`, "Generated with …"), and no message that presents an AI as writing the code.
- Commit messages follow Conventional Commits (`feat:`, `fix:`, `test:`, `ci:`, `docs:`, `refactor:`, `chore:`), which automated releases rely on. A person merges each PR with a merge commit or a squash merge; a squash commit gets a Conventional title. PR titles are short and action-driven, with no type prefix.
- Never commit, push or merge on `main`.
- Pushes go to working branches only.
- Merges happen only into a working branch: `main` into a branch that has fallen behind, or one related working branch into another.

### 3. Pull requests

- **Opening:** agents never open PRs. When work is ready, the agent gives the user the branch link and a PR description draft in the format below.
- **Merging:** agents never merge PRs. A PR is merge-ready when self-review is done, CI is green, the branch is up to date with `main`, coverage is not below `main`, no review threads are open and the description is complete. The agent then tells the user it is ready, and the user merges it by hand.
- **After a merge:** the session that did the work watches `main`'s CI run and reports the result.
- **Closing:** agents never close PRs. To recommend closing one, the agent says why and what follow-up it suggests; the user closes it.

### 4. PR description format

This is also the repo's `.github/pull_request_template.md`.

**Header (3 lines at most):** CI status badge · **Type** (Feature, Fix, Security, Performance, Refactor, Tests, CI/Build, Docs or Chore) and what it does in 8 words or fewer · **Target** branch · **Related** PRs (e.g. "Follow-up to #12").

#### Overview

- **What:** what this PR does, in plain language. 1–3 paragraphs of at most 5 sentences each, scaled to the size of the PR. Reviewed for flow: easy to read aloud.
- **Why:** the purpose, looking forward: how it moves the product toward its vision. About the same length as What.
- **How:** a little more detail for reviewers and for later. Lists or tables of what was added, changed or removed, and which principles shaped the design.

#### Preview and Impact

- **Preview:** for each change you can see, a before and after screenshot or recording, each with a one-phrase caption and 1–2 bullets saying what to look for. "No UI changes." when there are none.
- **Impact:** how the change affects each user group, as bullets or a table. Today that's one group: **Users**.

#### Testing

1–8 bullets, scaled to the PR:

- Specs added and updated, by type (unit, integration, browser).
- Coverage: lines, branches and functions as percentages, with the change versus `main`. It never drops.
- Mutation score.
- Functional testing: what was tried by hand or in the real browser, and the result.

#### Code quality

A checklist for the reviewer or self-reviewer. Each ticked item gets a 1–2 sentence note on how this PR meets it.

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

### 5. How the rules are enforced

| Where                                           | What it does                                                                                       | Set up by      |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------- |
| `AGENTS.md` (and `CLAUDE.md`, which imports it) | The full rules, read by every agent working in the repo                                            | Step 0         |
| Environment setup script                        | Sets the git identity, loads the condensed rules into every session, turns off AI attribution      | Now            |
| Git hooks (`.githooks/`)                        | Refuse commits on `main`, AI trailers in messages, and pushes to `main` or of badly named branches | Step 0         |
| Claude Code hook (`.claude/settings.json`)      | Blocks commit, push and merge on `main`, and opening, merging or closing PRs                       | Step 0         |
| `scripts/repo-rules.mjs`                        | The one place the checks live; both kinds of hook use it, and it is fully unit-tested              | Step 0         |
| GitHub ruleset on `main`                        | Requires a PR, blocks force pushes and deletion; later also requires CI to pass                    | You, in GitHub |

## Engineering principles and check-in checklist

Every change is written test-first and checked against the same list before it merges.

**Test-first loop:** failing test, then the smallest code that passes, then refactor. Every bug fix starts with a test that reproduces it.

**Check-in checklist, per pull request:**

- [ ] Tests written first; CI green; coverage 100%
- [ ] DRY: no logic duplicated
- [ ] KISS: no simpler version available
- [ ] YAGNI: nothing serves only a future feature
- [ ] Single responsibility: each module does one thing
- [ ] Modularity: dependency checker passes; parts swappable
- [ ] Abstraction: callers see the port, not the detail
- [ ] SOLID, especially open/closed (providers added, not edited) and dependency inversion (depend on ports)
- [ ] Patterns justified, not over-designed
- [ ] Performance budget held; decision record written if a decision was made; docs updated

## Coverage policy

- 100% lines, branches, functions and statements on unit and integration tests, enforced in CI.
- Browser tests cover user scenarios: every status, two windows, tab moved, closed or unloaded. Line coverage inside a loaded extension isn't reliably measurable, so entry points stay humble.
- There is no server; the service worker is the background and is covered like everything else.
- Stryker mutation score tracked on the core package, with a minimum raised as it stabilizes.
