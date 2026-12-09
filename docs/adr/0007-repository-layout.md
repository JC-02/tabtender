# 0007. Use a pnpm workspace with core, provider and extension packages

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Provider knowledge must stay out of the core, and new providers must be added without editing it.

## Decision

A pnpm workspace: `packages/core`, `packages/provider-claude-code`, `apps/extension`.

## Alternatives considered

A single package.

## Consequences

Package boundaries make the layer rules enforceable (ADR 0013).
