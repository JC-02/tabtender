# 0011. Test in Chromium with Playwright and the extension loaded

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Tab titles, favicons, the toolbar count and the side panel can only be checked in a real browser.

## Decision

Playwright, loading the built extension into Chromium.

## Alternatives considered

Puppeteer.

## Consequences

Browser tests cover user scenarios: every status, two windows, tabs moved, closed or unloaded.
