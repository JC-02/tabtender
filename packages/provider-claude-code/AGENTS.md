# How a provider package is built

A provider package teaches Tabtender one coding agent's web app. It is the only code that knows that
app's pages. This one covers Claude Code on claude.ai.

## What it supplies

One object implementing the core's `ProviderAdapter` port (`@tabtender/core`). The adapter itself is
built in step 2; the values below come from the spike captures.

| Member                      | Claude Code value                                                                       |
| --------------------------- | --------------------------------------------------------------------------------------- |
| `id`                        | `'claude-code'`                                                                         |
| `scope.matches`             | `https://claude.ai/code/*`                                                              |
| `scope.paneSelector`        | The session's own pane (`primary-pane`); never the sidebar, which shows other sessions  |
| `scope.markers`             | `code-prompt-stop`, `TurnStatusClayMark`, `response-status-announcer`, `init-checklist` |
| `isSessionDataRequest(url)` | Path `/v1/code/sessions/<id>`, any query string                                         |
| `readSignals(snapshot)`     | Page snapshot to the six standard signals, using the English status strings (ADR 0022)  |
| `readSessionData(body)`     | Session data fields to the core's `SessionData`; `worker_status` becomes `workerIdle`   |
| `accentColor`               | Claude orange, for extension UI only                                                    |

## Rules

- Depend only on `@tabtender/core`. Never import another provider or the extension app; `pnpm arch` checks this.
- Keep everything pure: `readSignals` and `readSessionData` take plain data and return plain data. No DOM, no `chrome.*`, no network.
- Every rule is tested against a fixture in `fixtures/` (see `fixtures/README.md` and the root AGENTS.md, "How to capture a fixture").
- Strings are matched in English; another interface language needs its own captured strings.
- The core's status rules are tested with each fixture written as the signals this adapter should produce
  (`packages/core/src/domain/rules.test.ts`); `readSignals` must produce exactly those.
- Set `turnFinished` only once a turn has ended, never for a session still booting, and leave
  `usageLimitReached` and `starting` unset until a capture confirms how the page shows them (ADR 0022).
- A second question asked straight after a first one, with no Working phase between, keeps the status
  Needs input and does not light up again (ADR 0023). If a capture shows that happening, this adapter
  needs a signal for a new question.

## Adding another provider

Copy this package's layout to `packages/provider-<name>/`, run the provider's own spike to capture
fixtures, implement `ProviderAdapter`, and register it in the extension. Nothing in `packages/core`
should need to change; if it does, that change gets a decision record.
