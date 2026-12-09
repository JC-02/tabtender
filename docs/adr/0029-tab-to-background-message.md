# 0029. Report each tab's presentation to the background in one versioned message

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Step 4 counts lit tabs per window on the toolbar badge, so the background needs to know what every session tab shows. The tab already works out its title, status and light (0023, 0028). The in-tab code is close to its 15 KB budget (0005): about 330 bytes were left when this step started.

## Decision

- The tab status script sends one message to the background, `{ v: 1, tab }`, where `tab` is the `TabPresentation` it now shows (title, status, lit), or `null` once the tab left its session.
- It is sent only when the presentation changes: the presenter that shows the tab also reports it, so it reports exactly when the tracker redraws. A tab that showed nothing doesn't report leaving, so a page load sends nothing until there is something to show.
- The tab, its window and its URL come from Chrome (`sender.tab`, `sender.url`), never from the message. The background accepts the message only from this extension, with a sender tab, and only if the version matches.
- `v` is the contract version. A change to the message's shape raises it, so a tab left open from before an update and a newer background ignore each other's messages rather than misread them.
- Sending can't break the tab: an unreachable background or a reloaded extension is ignored.
- The tab script uses Chrome's own `chrome.runtime` global, not WXT's cross-browser shim, which costs about 70 bytes of the budget.

## Alternatives considered

- **Send the whole session record:** the background would duplicate the tab's state and the message would grow with every field. The presentation is what the badge and, later, the panel show.
- **Let the background poll tabs:** timers and requests the budget rules out, and a sleeping service worker would miss changes.
- **A long-lived port per tab:** keeps the service worker awake for no gain; one-off messages wake it when needed.

## Consequences

- The in-tab code grew by about 270 bytes, to 15,319 bytes of 15,360.
- The provider isn't in the message: the background works it out from the sender's URL with each provider's `isSessionPage`.
- What the panel needs later (repo, branch, status line) will need a new version of the message, and in-tab bytes to carry it.
