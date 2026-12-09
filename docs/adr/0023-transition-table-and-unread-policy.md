# 0023. Apply verdicts through an explicit transition table, with an unread policy

- **Status:** Accepted, narrowed by 0028
- **Date:** 2026-12-09

## Context

Decision 0006 chose a typed transition table. A new verdict can repeat the current status, would relight a tab the user has already viewed, or would move a running session back to booting. Each of these must be a visible outcome, not a silent assignment. The product spec says four statuses light up until the tab is viewed, and a viewed Done or Stopped rests as Idle.

## Decision

- `TRANSITIONS` (not exported from the package, so callers can't change the policy) lists every pair of current status (9) and verdict status (8) as one of `changed`, `same`, `absorbed` or `rejected`, the same words `applyVerdict` reports as its outcome, laid out one row per current status.
- `same`: the status holds; a new Failed reason or Unknown cause is taken without lighting up again.
- `absorbed`: Idle stays Idle on Done or Stopped, so a viewed tab does not light up again; Stopped stays Stopped on Done, so a stopped turn is not relabelled once its Stop signal clears; Failed stays Failed on Done for the same reason, once a provider's error announcement clears.
- `rejected`: a move into Starting from anything but Unknown. A session boots once; the only later boot captured, a worker restart, is really a Stopped turn. The record keeps its status, which is safe because Starting never lights up.
- `applyVerdict(record, verdict, now)` returns `{ outcome, record }` with outcome `changed`, `same`, `absorbed` or `rejected`; the record is returned untouched for anything but `changed`.
- Unknown is treated as a pause: entering it keeps `unread` and records `statusBeforeUnknown`, and the verdict that leaves Unknown is judged from that status. A repeated Unknown is a no-op. Viewing a briefly Unknown tab rests the remembered status too, so a viewed tab that was briefly unloaded or unmatched comes back Idle, not lit.
- Unread: entering Needs input, Done, Stopped or Failed sets `unread`; entering Starting, Working or Watching clears it, since those have no lit icon. `viewTab(record, now)` clears `unread` and turns Done or Stopped into Idle.
- Domain functions take `now` as a number. The domain may not import ports, so the application layer reads it from the `Clock` port.
- The platform's own `unread` flag is not used yet; how it combines with viewing is decided in step 4, where it is first available.

## Alternatives considered

- Accepting every verdict: a viewed tab would relight on the next identical signal, and a crash would show Starting.
- An XState statechart: rejected in 0006.
- Storing only the last classified status and deriving Idle and Unknown when displaying them: removes the Idle row and the remembered status, but a viewed Done followed by Stopped would light up again.
- A table generated from rules in code: shorter, but the refusals would be hidden in conditions instead of read off the table.

## Consequences

Every transition is visible in one table and checked by a test that states the policy independently. Callers can act on the outcome, for example to update the badge only when a record changed.
