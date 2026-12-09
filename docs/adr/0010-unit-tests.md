# 0010. Use Vitest with V8 coverage at 100%

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Unit and integration tests should use the same build tool as the app, and coverage must never drop.

## Decision

Vitest with V8 coverage, thresholds at 100% for lines, branches, functions and statements, enforced in CI.

## Alternatives considered

Jest.

## Consequences

One Vitest run covers the whole workspace; humble entry points are covered by browser tests instead.
