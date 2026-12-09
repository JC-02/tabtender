# 0028. Light a tab on a change, and clear it when the tab is shown

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Decision 0023 lights four statuses when they're entered and left the platform's own `unread` flag for step 4. In the tab, two questions remained: does a tab light for what it shows when first opened, and does a status that arrives while you're looking at the tab light?

## Decision

- What a tab shows when it's first opened isn't a change: it lights only if the platform's session data says the session is unread. This narrows 0023's note on the platform flag; how it combines across tabs is still step 4's.
- A status that arrives while the tab is visible lights anyway. Only the tab being shown again (`visibilitychange` to visible) counts as viewing it, which turns a viewed Done or Stopped into Idle.
- Working's three dots step once a second in visible and background tabs alike, and not at all with reduced motion. It's the only timer in the tab.

## Alternatives considered

- Treating a status that arrives in a visible tab as seen: fewer lit icons, but a result that lands while you're reading another window can be missed.
- Lighting every tab on first sight: reopening a browser would light every finished session.

## Consequences

You never miss a result because its tab happened to be in front, at the cost of a lit icon in the tab you're watching until you switch away and back.
