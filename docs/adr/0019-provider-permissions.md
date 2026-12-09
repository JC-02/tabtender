# 0019. Request provider permissions optionally, per provider

- **Status:** Accepted, narrowed by 0027 until the settings screen exists
- **Date:** 2026-12-09

## Context

Host access should be as narrow as possible and match what the user turned on.

## Decision

Optional host permissions per provider, requested when that provider is turned on.

## Alternatives considered

Access to all sites at install.

## Consequences

A smaller permission prompt at install, and a simpler store review.
