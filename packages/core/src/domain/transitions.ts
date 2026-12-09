// The typed transition table (Build plan decision 6; docs/adr/0023): what a new rules verdict does to a
// record's current status. Every pair is listed, so no-ops and refusals are explicit, never silent.

import type { Verdict, VerdictStatus } from './rules.ts';
import type { SessionRecord } from './session.ts';
import type { Status } from './status.ts';
import { lightsUp } from './unread.ts';

/**
 * What a verdict does to a record, cell by cell:
 * - changed: the record takes the verdict's status.
 * - same: the status already holds; only a new Failed reason or Unknown cause is taken.
 * - absorbed: Idle stays Idle on Done or Stopped, so a viewed tab does not light up again; Stopped stays
 *   Stopped on Done, since a finished turn after Stop is still the stopped turn; Failed stays Failed on Done
 *   for the same reason once the error announcement clears.
 * - rejected: the record keeps its status. A session boots once, so only Unknown may become Starting.
 */
export type Outcome = 'changed' | 'same' | 'absorbed' | 'rejected';

// biome-ignore format: one aligned row per current status keeps the table readable as a table
export const TRANSITIONS: Readonly<Record<Status, Readonly<Record<VerdictStatus, Outcome>>>> = {
  starting:      { starting: 'same',     working: 'changed', watching: 'changed', 'needs-input': 'changed', done: 'changed',  stopped: 'changed',  failed: 'changed', unknown: 'changed' },
  working:       { starting: 'rejected', working: 'same',    watching: 'changed', 'needs-input': 'changed', done: 'changed',  stopped: 'changed',  failed: 'changed', unknown: 'changed' },
  watching:      { starting: 'rejected', working: 'changed', watching: 'same',    'needs-input': 'changed', done: 'changed',  stopped: 'changed',  failed: 'changed', unknown: 'changed' },
  'needs-input': { starting: 'rejected', working: 'changed', watching: 'changed', 'needs-input': 'same',    done: 'changed',  stopped: 'changed',  failed: 'changed', unknown: 'changed' },
  done:          { starting: 'rejected', working: 'changed', watching: 'changed', 'needs-input': 'changed', done: 'same',     stopped: 'changed',  failed: 'changed', unknown: 'changed' },
  idle:          { starting: 'rejected', working: 'changed', watching: 'changed', 'needs-input': 'changed', done: 'absorbed', stopped: 'absorbed', failed: 'changed', unknown: 'changed' },
  stopped:       { starting: 'rejected', working: 'changed', watching: 'changed', 'needs-input': 'changed', done: 'absorbed', stopped: 'same',     failed: 'changed', unknown: 'changed' },
  failed:        { starting: 'rejected', working: 'changed', watching: 'changed', 'needs-input': 'changed', done: 'absorbed', stopped: 'changed',  failed: 'same',    unknown: 'changed' },
  unknown:       { starting: 'changed',  working: 'changed', watching: 'changed', 'needs-input': 'changed', done: 'changed',  stopped: 'changed',  failed: 'changed', unknown: 'same' },
};

export interface Applied {
  readonly outcome: Outcome;
  readonly record: SessionRecord;
}

/**
 * Applies a rules verdict to a record. `now` comes from the Clock port. A verdict that ends a brief
 * Unknown is judged from the status the tab had before it (docs/adr/0023), so a tab that was briefly
 * unloaded or unmatched comes back as it was instead of lighting up again.
 */
export function applyVerdict(record: SessionRecord, verdict: Verdict, now: number): Applied {
  const before = record.statusBeforeUnknown;
  if (before === null || verdict.status === 'unknown') return step(record, verdict, now);
  const resumed = { ...record, status: before, unknownCause: null, statusBeforeUnknown: null };
  const applied = step(resumed, verdict, now);
  if (applied.outcome === 'rejected') return { outcome: 'rejected', record };
  return { outcome: 'changed', record: { ...applied.record, updatedAt: now } };
}

function step(record: SessionRecord, verdict: Verdict, now: number): Applied {
  const outcome = TRANSITIONS[record.status][verdict.status];
  if (outcome === 'absorbed' || outcome === 'rejected') return { outcome, record };

  const unknownCause = verdict.status === 'unknown' ? verdict.cause : null;
  const failureReason = verdict.status === 'failed' ? verdict.reason : null;
  if (outcome === 'same') {
    if (unknownCause === record.unknownCause && failureReason === record.failureReason) {
      return { outcome, record };
    }
    return {
      outcome: 'changed',
      record: { ...record, unknownCause, failureReason, updatedAt: now },
    };
  }

  // Unknown is a pause: it keeps unread and remembers the status it interrupted.
  const entersUnknown = verdict.status === 'unknown';
  return {
    outcome,
    record: {
      ...record,
      status: verdict.status,
      unknownCause,
      failureReason,
      statusBeforeUnknown: entersUnknown ? record.status : null,
      unread: entersUnknown ? record.unread : lightsUp(verdict.status),
      updatedAt: now,
    },
  };
}
