// The typed transition table (Build plan decision 6; docs/adr/0023): what a new rules verdict does to a
// record's current status. Every pair is listed, so no-ops and refusals are explicit, never silent.

import type { Verdict, VerdictStatus } from './rules.ts';
import type { SessionRecord } from './session.ts';
import type { Status } from './status.ts';
import { lightsUp } from './unread.ts';

/**
 * - change: the record takes the verdict's status.
 * - same: the status already holds; only a new Failed reason or Unknown cause is taken.
 * - absorbed: Idle stays Idle on Done or Stopped, so a viewed tab does not light up again.
 * - rejected: the record keeps its status. A session boots once, so only Unknown may become Starting.
 */
export type Transition = 'change' | 'same' | 'absorbed' | 'rejected';

export type Outcome = 'changed' | 'same' | 'absorbed' | 'rejected';

// biome-ignore format: one aligned row per current status keeps the table readable as a table
export const TRANSITIONS: Readonly<Record<Status, Readonly<Record<VerdictStatus, Transition>>>> = {
  starting:      { starting: 'same',     working: 'change', watching: 'change', 'needs-input': 'change', done: 'change',   stopped: 'change',   failed: 'change', unknown: 'change' },
  working:       { starting: 'rejected', working: 'same',   watching: 'change', 'needs-input': 'change', done: 'change',   stopped: 'change',   failed: 'change', unknown: 'change' },
  watching:      { starting: 'rejected', working: 'change', watching: 'same',   'needs-input': 'change', done: 'change',   stopped: 'change',   failed: 'change', unknown: 'change' },
  'needs-input': { starting: 'rejected', working: 'change', watching: 'change', 'needs-input': 'same',   done: 'change',   stopped: 'change',   failed: 'change', unknown: 'change' },
  done:          { starting: 'rejected', working: 'change', watching: 'change', 'needs-input': 'change', done: 'same',     stopped: 'change',   failed: 'change', unknown: 'change' },
  idle:          { starting: 'rejected', working: 'change', watching: 'change', 'needs-input': 'change', done: 'absorbed', stopped: 'absorbed', failed: 'change', unknown: 'change' },
  stopped:       { starting: 'rejected', working: 'change', watching: 'change', 'needs-input': 'change', done: 'change',   stopped: 'same',     failed: 'change', unknown: 'change' },
  failed:        { starting: 'rejected', working: 'change', watching: 'change', 'needs-input': 'change', done: 'change',   stopped: 'change',   failed: 'same',   unknown: 'change' },
  unknown:       { starting: 'change',   working: 'change', watching: 'change', 'needs-input': 'change', done: 'change',   stopped: 'change',   failed: 'change', unknown: 'same' },
};

export interface Applied {
  readonly outcome: Outcome;
  readonly record: SessionRecord;
}

/** Applies a rules verdict to a record. `now` comes from the Clock port. */
export function applyVerdict(record: SessionRecord, verdict: Verdict, now: number): Applied {
  const transition = TRANSITIONS[record.status][verdict.status];
  if (transition === 'absorbed' || transition === 'rejected')
    return { outcome: transition, record };

  const unknownCause = verdict.status === 'unknown' ? verdict.cause : null;
  const failureReason = verdict.status === 'failed' ? verdict.reason : null;

  if (transition === 'same') {
    if (unknownCause === record.unknownCause && failureReason === record.failureReason) {
      return { outcome: 'same', record };
    }
    return {
      outcome: 'changed',
      record: { ...record, unknownCause, failureReason, updatedAt: now },
    };
  }

  return {
    outcome: 'changed',
    record: {
      ...record,
      status: verdict.status,
      unknownCause,
      failureReason,
      unread: lightsUp(verdict.status),
      updatedAt: now,
    },
  };
}
