# 0030. Count lit tabs per window on the badge, and keep session tabs loaded

- **Status:** Accepted
- **Date:** 2026-12-09

## Context

Everything is per window (AGENTS.md). Step 4 adds the toolbar badge, which counts the tabs that need the user, and keeps session tabs from being unloaded by Memory Saver. The background's service worker can stop at any time, and Chrome's badge is either global or per tab, never per window.

## Decision

- **Records:** the background keeps one `SessionRecord` per session tab in `chrome.storage.session`, one key per tab, through the `SessionStore` port. It survives the service worker stopping and is cleared with the browser session, as tab ids are. Events are handled one at a time.
- **Tab events:** a closed tab is dropped; a tab moved to another window moves with its count; a tab Chrome swaps for another keeps its record under the new id; a tab whose URL leaves every provider's session pages is dropped.
- **Unloaded tabs:** a discarded tab becomes Unknown (cause `unloaded`) at once, through the transition table, with no grace period. Its icon isn't ours to draw while it's unloaded, so this shows only in the record (and the panel later). A lit tab keeps counting as the status it had (`statusBeforeUnknown`), because the user still hasn't seen it. This replaces the Architecture tab's grace period before Unknown.
- **The count:** a window's badge counts its lit tabs (unread Needs input, Failed, Stopped or Done), and is empty at zero. Its colour is the most urgent lit status's colour on its tab icon, in the order Needs input, Failed, Stopped, Done: blocked on you, then broken, interrupted, finished. The rule lives in the core (`attentionOf`); the `Badge` port takes the result per window.
- **Per-window badge on Chrome:** the badge is set on every tab of the window, so whichever tab is in front shows that window's count. It is set again when a tab opens, loads a page or moves in (tracked or not). Every recount runs in turn with the tab events, so an older count never lands last; recounts of a window still waiting their turn are merged, and a change that can't move the badge (a new title, an unload) doesn't recount.
- **Badge colours:** Chrome's badge takes colour values, not CSS variables, so they come from the favicon palette in code, as the favicon's do (0009). The text is white or near black, whichever has the higher contrast on that colour; every badge colour is checked at 4.5:1 or more.
- **Keep loaded:** the first report from a session tab sets `autoDiscardable: false` on it, through a new `TabControl` port, and a tab Chrome swaps in gets it too. A tab dropped from the records (it left the sessions) is released, so Chrome may unload it again. Turning this off is a later setting.
- **Permissions:** `storage` for session storage, and host access to `https://claude.ai/code*`, the same pages the in-tab scripts already run on (0027), so the background can see a session tab's URL. A tab whose URL it can't see has left those pages.

## Alternatives considered

- **One global badge, recounted on focus:** shows the wrong window's count whenever a window that isn't focused is visible beside the focused one. With per-tab badges, a window coming to the front needs no recount.
- **A grace period before Unknown on unload:** needs a timer in the background and would still have to keep the count; the count is what the user sees today.
- **Drop a discarded tab from the count:** a result the user never saw would vanish from the badge.
- **The `tabs` permission for URLs:** shows the user a broader warning ("Read your browsing history") for a need the matching host access already meets.

## Consequences

- The badge is correct per window even with several windows side by side.
- Setting the badge on every tab of a window costs a few calls per tab on each change; windows hold few tabs and changes are rare.
- Chrome's built-in Memory Saver no longer unloads session tabs, which costs memory for long-idle sessions until the setting exists.
- The badge can lag a hidden session tab whose page pauses its updates, because a tab reports only what its page shows (the known limit from step 3).
