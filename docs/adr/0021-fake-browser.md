# 0021. Test with in-memory port fakes and WXT's fakeBrowser

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Application code (`StatusTracker`, `SessionRegistry`, `AttentionService`) must be tested without Chrome, and so must the Chrome adapters.

## Decision

In-memory fakes of the browser ports in `@tabtender/core/testing` for application tests; WXT's `fakeBrowser` (an in-memory `chrome.*`) for the Chrome adapter tests, via the extension's Vitest project.

## Alternatives considered

Mocking `chrome.*` by hand in each test; only browser tests.

## Consequences

Fakes are tested like production code, and a layer rule keeps them out of production. No hand-written `chrome.*` mocks.
