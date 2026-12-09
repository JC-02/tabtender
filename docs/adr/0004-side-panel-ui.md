# 0004. Write the side panel in Preact with Signals

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

The side panel lists a window's sessions, grouped and live-updating, and must open in under 100 ms with 20 sessions.

## Decision

Preact (about 4 KB) with Signals for state.

## Alternatives considered

Svelte 5, SolidJS, Lit.

## Consequences

Component code without React's weight. Used only in the side panel, never in the tab (ADR 0005).
