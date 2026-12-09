# 0009. Render favicons from SVG at runtime

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Status icons appear in tabs (16×16), the side panel and the toolbar, in light and dark variants.

## Decision

SVG templates rendered to favicon data URLs at runtime.

## Alternatives considered

Pre-made PNG sets.

## Consequences

One source for every size and theme; a favicon redraws only when status or unread changes.
