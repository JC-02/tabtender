# Capturing session data

The session response can't be read by a snippet without sending a request of our own, which Tabtender
never does (AGENTS.md, "Rules that must never be broken"). Copy the response the page itself loaded:

1. Open DevTools on the session page, then the **Network** panel, and reload the page.
2. Filter by `v1/code/sessions/`. Pick the request whose path ends in the session id (it may carry a
   query string such as `?omit_bound_device=true`).
3. Right-click it, then **Copy › Copy response**.
4. Paste it into a new file under `fixtures/session-data/` as the `response` field, and clean it as the
   repo's AGENTS.md says ("How to capture a fixture").
