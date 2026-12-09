# 0025. Read a copy of the page's session data through a read-only fetch tap

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

The session's title, repo and bucket come from the session data the page itself loads. Tabtender makes no requests of its own, and its content script runs in an isolated world that can't see the page's `fetch`.

## Decision

- A page hook runs in the page's own world at `document_start` and wraps whatever `fetch` the page has, so it coexists with the page's own wrapper. It returns the page's promise unchanged, and never changes, delays or re-sends a request.
- For a request the provider recognises as session data (path match, query ignored), it reads `response.clone().json()` after the page has its response. Error responses are skipped, and any error switches the tap off for the rest of the page's life.
- It sends one window message, `{ source: 'tabtender:page-hook', url, body }`, to its own origin, with the request URL so the tracker takes only the data of the session the page shows (`ProviderAdapter.isSessionDataFor`). The content script accepts it only from its own window and origin, and the adapter validates the body before use.

## Alternatives considered

- Requesting the session data ourselves: against the privacy rules.
- `chrome.debugger` or `webRequest` body access: far wider permissions, and `webRequest` can't read bodies in Manifest V3.
- Reading the title from the DOM: no repo or bucket, and more markup to depend on.

## Consequences

The page's own traffic is the only source, so Tabtender sees nothing until the page loads its session. Any page script can post the same message; the worst it can do is set the tab's title and icon, since the body is validated and nothing leaves the tab.
