# 0001. Use strict TypeScript

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

The extension has four parts (page hook, content script, service worker, side panel) that share one session record and typed messages. Mistakes in those shared shapes are the most likely source of silent bugs.

## Decision

TypeScript with `strict`, `noUncheckedIndexedAccess` and `noImplicitOverride`, pinned to 6.0.x. TypeScript 7.0 (the native compiler) ships without the JavaScript API that dependency-cruiser and Stryker's type checker load, so 7 waits until those tools support it.

## Alternatives considered

JavaScript.

## Consequences

Shared types catch shape mismatches at compile time. Revisit the 6.0 pin when the tools support TypeScript 7.
