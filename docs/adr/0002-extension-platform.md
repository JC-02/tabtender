# 0002. Build on Manifest V3

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Chrome has deprecated Manifest V2 and the Chrome Web Store no longer accepts it.

## Decision

Manifest V3, with a service worker as the background.

## Alternatives considered

Manifest V2.

## Consequences

The service worker can stop at any time, so all state lives in `chrome.storage`, never only in memory (Architecture, "State and storage").
