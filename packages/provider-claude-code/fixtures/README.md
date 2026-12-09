# Claude Code fixtures

Captured from claude.ai/code during the spike (December 2026) and cleaned: chat text, titles, ids, status
lines, costs and prompts are placeholders such as `<title>`. Field names and status-relevant values are exact.

| Folder          | Shape                                                                           | Used for                             |
| --------------- | ------------------------------------------------------------------------------- | ------------------------------------ |
| `page/`         | `{ description, capturedOn, source, snapshot: PageSnapshot, expected: Status }` | `readSignals`, then the status rules |
| `session-data/` | `{ description, capturedOn, source, response, expected: Status }`               | `readSessionData`                    |

The live site wraps the session in a `response_shape` key (`wrapped-response.json`, seen on 2026-12-09); the
spike captures show it unwrapped. The adapter reads both.

`expected` is the status the extension should show for that capture. For session data it assumes a page
with no open turn. `src/fixtures.test.ts` checks every file's shape.

Still to capture (the extension shows Unknown until each exists): a new session's pane after booting and
before its first prompt (until then an empty pane reads as a finished turn, so such a session shows Done),
usage limit reached, a real platform
failure, Starting, Stopped in the session data, a tool-approval prompt, the `watch` and `events` streams,
and interface languages other than English. See `../AGENTS.md` for how to capture one.

Core status rules that wait on a capture: Failed (both the platform failure and the usage limit) and Starting
exist in `packages/core` with synthetic tests only (ADR 0022). This adapter leaves their signals unset until
a fixture here shows them.
