# 0024. Give each marker its selector in the provider's watch scope

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

The content script has to find each marker and the Stop control in the session pane, but only the provider package may know the provider's markup (AGENTS.md, "Adapter rules"). Until now the `WatchScope` port carried marker names alone.

## Decision

- `WatchScope.markers` is a list of `{ name, selector }`, and `WatchScope.stopSelector` names the Stop control. The pane reader reports the names of the markers whose selector matches.
- Claude Code's selectors are test ids, except the turn mark, which also matches a class name containing `TurnStatusClayMark`. The pane and turn mark selectors are unconfirmed until the manual check on real pages.
- The read-only DevTools snippet in `packages/provider-claude-code/devtools/` holds the same selectors, and a test fails if the two drift apart.

## Alternatives considered

- Selectors in the extension: provider knowledge outside its package, against the adapter rules.
- A provider function that reads the DOM itself: the provider package would need DOM types and tests, and the snapshot would stop being plain data (0020).

## Consequences

A new provider supplies selectors as data, and the extension's DOM code stays provider-neutral. A markup change on the provider's side is a change to one table and its snippet.
