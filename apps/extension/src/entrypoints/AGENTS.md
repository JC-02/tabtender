# In-tab budgets

`page-hook.ts` and `tab-status.ts` run inside every Claude Code session tab, so they are held to the
project's budgets (AGENTS.md, "Rules that must never be broken"; ADR 0005):

- **Under 15 KB together**, as built by `pnpm build` (`.output/chrome-mv3/page-hook.js` and
  `tab-status.js`). They are WXT unlisted scripts declared in `wxt.config.ts`, because WXT's
  content-script runtime would cost about 3 KB of the budget (ADR 0027).
- **No timers but one:** Working's dot step, once a second, in the tab presenter, never with reduced
  motion (ADR 0028). Nothing polls.
- **Observers stay narrow:** the session pane (and the document only to notice the pane appear or go,
  child changes only) and the page's `<head>` for its own title and icon changes. Never the sidebar.
- **No requests of our own:** the page hook only reads a copy of the page's own responses (ADR 0025).
- **One message out:** the tab status script reports its title, status and light to the background only
  when they change, through Chrome's own `chrome.runtime` global to save bytes (ADR 0029).

Entry points only wire adapters into controllers. Their logic lives in `src/adapters` and
`src/application`, where it's unit tested; the entry points themselves are covered by the browser tests.
