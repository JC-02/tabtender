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
a real platform failure
(`status_bucket: failed`), a usage-limited session after a reload (whether the error announcement is still
there; until a capture shows it, such a tab reads as Done), Starting, Stopped in the session data, a tool-approval prompt, the `watch` and `events` streams,
and interface languages other than English. See `../AGENTS.md` for how to capture one.

A turn that ends in an error is Failed: with the usage-limit card it is the usage limit (`page/usage-limit.json`,
captured 2026-12-09), and without it a platform failure. Core rules that still wait on a capture: Failed from
the session data (`status_bucket: failed` and `usageLimitReached`) and Starting exist in `packages/core` with
synthetic tests only (ADR 0022). This adapter leaves those inputs unset until a fixture here shows them.
