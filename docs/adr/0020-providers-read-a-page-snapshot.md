# 0020. Providers read a plain page snapshot

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

The Claude Code adapter has to turn the session pane into status signals. If it read the DOM directly, it could only be tested in a browser, and each provider would repeat the DOM-watching code.

## Decision

The content script copies a provider-neutral `PageSnapshot` from the session pane: the markers present, the non-empty live-region texts, the button and status labels, and whether the user clicked Stop this turn. The adapter's `readSignals(snapshot)` is a pure function over that data. The adapter names what to watch through its `scope` (URL pattern, pane selector, markers).

## Alternatives considered

The adapter reads the DOM itself; the content script passes raw HTML.

## Consequences

Spike captures become fixtures without translation, adapter rules are unit- and mutation-tested, and the DOM-watching code is written once. A provider needing a signal the snapshot lacks adds a field to `PageSnapshot`, which is a core change reviewed like any other.
