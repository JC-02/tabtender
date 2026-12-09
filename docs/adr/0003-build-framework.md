# 0003. Build with WXT

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

One codebase should later produce Chrome, Edge, Firefox and Safari builds, with fast rebuilds while developing.

## Decision

WXT, which is built on Vite and targets several browsers from one source.

## Alternatives considered

Plasmo; CRXJS with Vite; a custom Vite setup.

## Consequences

Entry points follow WXT's conventions (`src/entrypoints/`). WXT also supplies `fakeBrowser` for unit tests (ADR 0021).
