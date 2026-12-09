# 0005. Keep in-tab code plain TypeScript under 15 KB

- **Status:** Accepted, narrowed by 0028
- **Date:** 2026-12-09

## Context

The page hook and content script run inside every claude.ai session tab, so they cost the user directly.

## Decision

Plain TypeScript with no framework, under 15 KB in total, and no timers.

## Alternatives considered

A UI framework.

## Consequences

Work happens only when the page changes. Size is a project budget checked at review.
