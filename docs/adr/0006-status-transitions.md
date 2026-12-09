# 0006. Model status changes as pure rules and a typed transition table

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Status comes from page signals and session data, checked in priority order. The logic must be easy to test against captured fixtures.

## Decision

Pure functions for the priority rules, plus a typed transition table, in the core's domain.

## Alternatives considered

An XState statechart.

## Consequences

No runtime dependency in the core; every rule is a plain function tested with fixtures and mutation testing. The rules and their order are in 0022; the table and the unread policy in 0023.
