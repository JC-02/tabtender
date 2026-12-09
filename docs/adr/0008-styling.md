# 0008. Style with CSS variables

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

The UI needs light and dark themes, design tokens, and a per-provider accent colour.

## Decision

CSS custom properties for tokens, themes and the provider accent.

## Alternatives considered

Tailwind.

## Consequences

No build-time CSS tooling; colours only through variables (AGENTS.md, "Design rules").
