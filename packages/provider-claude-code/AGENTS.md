# How a provider package is built

A provider package teaches Tabtender one coding agent's web app. It is the only code that knows that
app's pages. This one covers Claude Code on claude.ai.

## What it supplies

One object, `claudeCode` (`src/adapter.ts`), implementing the core's `ProviderAdapter` port
(`@tabtender/core`), plus its `isSessionDataRequest` check on its own so the page hook can bundle just
that. Every claude.ai string, marker, selector and path it uses lives in `src/page.ts`.

| Member                      | Claude Code value                                                                                                          |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `id`                        | `'claude-code'`                                                                                                            |
| `scope.matches`             | `https://claude.ai/code*` (the session list too)                                                                           |
| `scope.paneSelector`        | `[data-testid="primary-pane"]`, the session's own pane; unconfirmed until checked live                                     |
| `scope.markers`             | `code-prompt-stop`, `TurnStatusClayMark`, `response-status-announcer`, `init-checklist`, each with its selector (ADR 0024) |
| `scope.stopSelector`        | the `code-prompt-stop` marker's selector                                                                                   |
| `isSessionPage(url)`        | `https://claude.ai/code/cshk_<id>` or `https://claude.ai/code/session_<id>`                                                |
| `isSessionDataRequest(url)` | Path `/v1/code/sessions/<id>` on claude.ai, absolute or relative, any query string                                         |
| `readSignals(snapshot)`     | Page snapshot to the six standard signals, using the English status strings (ADR 0022)                                     |
| `readSessionData(body)`     | Session data fields to the core's `SessionData`; `worker_status` becomes `workerIdle`                                      |
| `accentColor`               | Claude orange `#D97757`, for extension UI only                                                                             |

How the page signals are read:

| Signal          | From                                                                                          |
| --------------- | --------------------------------------------------------------------------------------------- |
| `needsInput`    | "Needs your input" (announced or as a label), "Claude is asking: …" or "Proposing plan"       |
| `stopButton`    | the `code-prompt-stop` marker                                                                 |
| `working`       | the "Working" announcement                                                                    |
| `turnFinished`  | no Stop button or turn mark, and either "Claude finished the response" or no boot checklist   |
| `stopRequested` | a recorded Stop click, or an announcement ending in " Stopped"                                |
| `starting`      | always false until a new session is captured booting                                          |
| `turnFailed`    | no Stop button or turn mark, and "Claude’s response stopped with an error" (curly apostrophe) |
| `usageLimit`    | the `usage-limit-card-gauge` marker (the limit card in this session's transcript)             |

The composer's "Weekly limit reached" banner is account-wide, so it shows in every session and is never
read for a status: a finished tab with only the banner stays Done.

## Capturing

`devtools/page-snapshot.js` is a read-only snippet: paste it into the DevTools console on a session page
and it copies the page snapshot in the fixture format, and lists which selector matched each marker.
Session data is copied from the Network panel (`devtools/session-data.md`), never fetched. The snippet
holds the same selectors as `src/page.ts`; `src/devtools.test.ts` fails if they drift apart.

## Rules

- Depend only on `@tabtender/core`. Never import another provider or the extension app; `pnpm arch` checks this.
- Keep everything pure: `readSignals` and `readSessionData` take plain data and return plain data. No DOM, no `chrome.*`, no network.
- Every rule is tested against a fixture in `fixtures/` (see `fixtures/README.md` and the root AGENTS.md, "How to capture a fixture").
- Strings are matched in English; another interface language needs its own captured strings.
- The core's status rules are tested with each fixture written as the signals this adapter should produce
  (`packages/core/src/domain/rules.test.ts`); `readSignals` must produce exactly those.
- Set `turnFinished` only once a turn has ended, never for a session still booting, and leave
  the session data's `usageLimitReached` and `starting` unset until a capture confirms how they show
  (ADR 0022). The usage limit is read from the page instead (`usage-limit.json`).
- The limit card stays in the transcript. A later platform error in the same session, with the old card
  still showing, would read as usage-limit; a capture of that case would settle it.
- A second question asked straight after a first one, with no Working phase between, keeps the status
  Needs input and does not light up again (ADR 0023). If a capture shows that happening, this adapter
  needs a signal for a new question.

## Adding another provider

Copy this package's layout to `packages/provider-<name>/`, run the provider's own spike to capture
fixtures, implement `ProviderAdapter`, and register it in the extension. Nothing in `packages/core`
should need to change; if it does, that change gets a decision record.
