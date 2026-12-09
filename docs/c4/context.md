# C4 level 1: system context

Tabtender lives entirely inside the user's browser. It reads what the Claude Code web app has already
loaded and changes only the user's own tabs and toolbar; it sends no data anywhere and makes no network
requests of its own.

```mermaid
C4Context
  title System context: Tabtender

  Person(developer, "Developer", "Runs several cloud coding agent sessions, one per browser tab")

  System(tabtender, "Tabtender", "Browser extension: shows each session's title and live status in its tab, and a per-window attention count")

  System_Ext(chrome, "Chrome", "Tabs, favicons, toolbar badge, storage and the side panel")
  System_Ext(claude, "Claude Code web app", "claude.ai/code session pages and the session data they load")
  System_Ext(store, "Chrome Web Store", "Distributes and updates the extension")

  Rel(developer, chrome, "Switches between session tabs")
  Rel(tabtender, claude, "Reads page signals and session data passively, read-only")
  Rel(tabtender, chrome, "Sets tab titles, favicons and badge; stores session records")
  Rel(store, tabtender, "Installs and updates")

  UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

| Element             | Notes                                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Developer           | The only user group today                                                                                        |
| Tabtender           | Page hook and content script in each session tab, a background service worker, and later a side panel per window |
| Chrome              | Other Chromium browsers, Firefox and Safari follow as separate builds                                            |
| Claude Code web app | The first provider; each further provider is another external system read by its own adapter                     |
| Chrome Web Store    | No other hosting or servers                                                                                      |

Container and component diagrams come with the code they describe.
