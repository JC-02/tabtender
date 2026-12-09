# 0012. Measure test quality with Stryker mutation testing

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Coverage shows code ran, not that tests would notice it breaking.

## Decision

Stryker mutation testing on the core package, from step 1, with a minimum score raised as it stabilises (80 to start).

## Alternatives considered

Coverage only.

## Consequences

CI runs Stryker only when the core or its config changes, and the job always reports.
