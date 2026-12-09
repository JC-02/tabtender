# 0026. Unit test the DOM adapters with happy-dom

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

The pane reader, pane watcher and tab presenter use the DOM and `MutationObserver`, and need unit tests at 100% coverage (0010). Node has no DOM.

## Decision

happy-dom, pinned as a dev dependency of the extension only. A test file opts in with `// @vitest-environment happy-dom`; everything else keeps running in Node.

## Alternatives considered

- jsdom: slower, and its `MutationObserver` timing is no closer to Chrome's.
- Only browser tests: no line coverage inside a loaded extension (AGENTS.md, "Coverage policy").

## Consequences

Fast DOM tests that run with the rest of the unit suite. happy-dom isn't Chrome, so the browser tests stay the check on real behaviour.
