# 0027. Declare the in-tab scripts in the manifest until the settings screen exists

- **Status:** Accepted, extended by 0030
- **Date:** 2026-12-09

## Context

Decision 0019 requests provider host access optionally, when a provider is turned on, but there is no settings screen to turn one on until a later step. The in-tab code must also stay under 15 KB (0005), and WXT's content-script runtime alone is about 3 KB of it, including a location watcher with a timer.

## Decision

- The page hook (in the page's world) and the tab status script are declared in the manifest for `https://claude.ai/code*` (the session list too, since the app moves into a session without loading a page) at `document_start`, so access is granted at install.
- Both are WXT unlisted scripts declared in `wxt.config.ts`, not WXT content scripts, so WXT's content-script runtime isn't bundled.
- The optional, ask-when-turned-on flow of 0019 arrives with the settings screen, before the first release. 0019 is narrowed until then.

## Alternatives considered

- Optional access now, requested from the toolbar icon, with scripts registered at runtime: matches 0019 today, but adds a permission flow and background code to the first slice.
- WXT content scripts: 18.8 KB of in-tab code, over the budget.

## Consequences

One host is requested at install for now. The in-tab code is 14.3 KB and has no timers besides Working's dot step. Scripts declared this way don't get WXT's context helpers, which the in-tab code doesn't use.
