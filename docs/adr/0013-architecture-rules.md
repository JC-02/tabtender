# 0013. Enforce layers with dependency-cruiser in CI

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Ports and adapters only help if the import rules hold.

## Decision

dependency-cruiser rules in `.dependency-cruiser.cjs`, run in CI as the `architecture` job.

## Alternatives considered

Review by convention.

## Consequences

A pure domain, ports that see only the domain, a core with no dependencies, providers that depend only on the core, no Node built-ins in browser code, and no test fakes in production.
