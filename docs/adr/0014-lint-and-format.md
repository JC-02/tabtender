# 0014. Lint and format with Biome

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

One fast tool should lint and format everything.

## Decision

Biome.

## Alternatives considered

ESLint plus Prettier.

## Consequences

One config file; `biome ci` is the `lint` job.
