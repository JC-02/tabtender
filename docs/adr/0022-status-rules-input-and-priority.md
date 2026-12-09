# 0022. Classify status from neutral signals in a fixed priority order

- **Status:** Accepted
- **Date:** 2026-12-09 (updated the same day for the usage-limit capture)

## Context

Step 1 turns what a provider reports into one status (product spec, "Detection rules"). The rules live in the core, so they must not know any provider's strings or selectors. The spike showed that no single page signal decides a status: the Stop button stays during a question and disappears during a plan approval, a stopped turn looks finished, and a crashed worker shows the booting checklist again. Two states, Starting and a reached usage limit, have no full capture yet.

## Decision

`classify({ unloaded, page, session })` returns a `Verdict`, checked in this order, first match wins:

| #   | Status             | When                                                                                          |
| --- | ------------------ | --------------------------------------------------------------------------------------------- |
| 0   | Unknown, unloaded  | the browser unloaded the tab, so its signals are stale                                        |
| 1   | Needs input        | the page shows a needs-input signal, or the session's bucket is blocked                       |
| 2   | Working            | Stop button and a working signal                                                              |
| 3   | Stopped            | the turn finished after a Stop request (user click or a cut-off step)                         |
| 4   | Failed             | the turn finished after an error: usage-limit if either source names the limit, else platform |
| 5   | Watching           | bucket working, worker idle, no Stop button                                                   |
| 6   | Failed             | the session data names the usage limit or a failed bucket; same reason rule                   |
| 7   | Done               | the turn finished                                                                             |
| 8   | Starting           | the session is booting (unconfirmed)                                                          |
| 9   | Unknown, unmatched | nothing matched                                                                               |

- `Verdict` is a union: Failed always carries its reason, Unknown its cause, and no other status carries either. Idle is not a verdict; it comes from the unread policy (0023).
- `Signals` changes: `agentRunning` splits into `stopButton` and `working`, because the Stop button never decides Working alone; `stopped` becomes `stopRequested`, because Stopped also needs the turn to finish.
- `SessionData` changes: `workerStatus: string` becomes `workerIdle: boolean | null`, so the core never reads a provider's raw value; `usageLimitReached` is added. `SessionRecord` gains `failureReason`.
- When the bucket failed and the usage limit is reached, the reason is usage-limit, the more specific one.
- Stopped ranks above Watching: a Stop click is a page fact, and session data can still say working right after the turn. Done ranks below Watching, because the captured CI wait was a finished turn with a working bucket; whether a plain finished turn also reads that way needs a capture.
- `Signals` gains `turnFailed` (the page announced that the turn ended in an error) and `usageLimit` (the provider shows that a usage limit stopped the session), from the usage-limit capture. As with Stopped, Failed needs the turn to finish too, so an error announcement lingering into a new turn can't fail it, and the core holds that guard for every provider. `usageLimit` is read only for a failed turn, so a provider's account-wide limit notice alone never changes a status. The reason is usage-limit when either the page or the session data names the limit.
- A failed turn on the page ranks right after Stopped and above Watching: an announced error is a page fact, like a Stop click, and session data may still say working. A Stop request with an error stays Stopped. The session-data Failed rule stays as a second source below Watching.
- Starting ranks below Done, so an adapter must not report `turnFinished` for a session that has had no turn. Its signal is unconfirmed (the `init-checklist` marker, seen once, also present after a crash).
- The session-data usage-limit rule exists, but adapters leave `usageLimitReached` false until a capture shows how a provider reports it in session data (AGENTS.md, "Never guess a state that hasn't been captured"). The page signals come from a capture.

## Alternatives considered

- Rules over the raw page snapshot: puts provider strings in the core.
- One `agentRunning` flag decided by the adapter: hides the Stop-button caveat inside each adapter and repeats it per provider.
- Starting above Done: a finished turn on a restarted worker would read as booting.

## Consequences

Each adapter maps its page to eight booleans and its session data to the neutral fields; every captured state classifies correctly, and every priority conflict is a table test. Starting and the session-data Failed inputs need captures before any adapter sets them.
