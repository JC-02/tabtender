import { describe, expect, it } from 'vitest';
import { FakeClock } from '../testing/fake-browser.ts';
import type { Verdict, VerdictStatus } from './rules.ts';
import type { SessionRecord } from './session.ts';
import { STATUSES, type Status } from './status.ts';
import { applyVerdict, TRANSITIONS, type Transition } from './transitions.ts';

const VERDICT_STATUSES = STATUSES.filter((s): s is VerdictStatus => s !== 'idle');

// The policy stated once, independently of the table it checks.
function expectedTransition(from: Status, to: VerdictStatus): Transition {
  if (from === to) return 'same';
  if (from === 'idle' && (to === 'done' || to === 'stopped')) return 'absorbed';
  if (to === 'starting' && from !== 'unknown') return 'rejected';
  return 'change';
}

const verdictFor = (status: VerdictStatus): Verdict => {
  if (status === 'failed') return { status, reason: 'platform' };
  if (status === 'unknown') return { status, cause: 'unmatched' };
  return { status };
};

const record = (status: Status, unread = false): SessionRecord => ({
  tabId: 1,
  windowId: 1,
  provider: 'claude-code',
  sessionId: 'session_1',
  title: '<title>',
  repo: null,
  branch: null,
  environment: null,
  status,
  unknownCause: status === 'unknown' ? 'unmatched' : null,
  failureReason: status === 'failed' ? 'platform' : null,
  unread,
  statusLine: null,
  updatedAt: 0,
});

const clock = new FakeClock(1000);

describe('TRANSITIONS', () => {
  it('has a row for every status and a column for every verdict status', () => {
    expect(Object.keys(TRANSITIONS)).toEqual([...STATUSES]);
    for (const row of Object.values(TRANSITIONS)) {
      expect(Object.keys(row).sort()).toEqual([...VERDICT_STATUSES].sort());
    }
  });

  describe.each(STATUSES)('from %s', (from) => {
    it.each(VERDICT_STATUSES)(`to %s`, (to) => {
      expect(TRANSITIONS[from][to]).toBe(expectedTransition(from, to));
    });
  });
});

describe('applyVerdict', () => {
  it.each<readonly [Status, VerdictStatus, boolean]>([
    ['working', 'needs-input', true],
    ['working', 'done', true],
    ['working', 'stopped', true],
    ['working', 'failed', true],
    ['needs-input', 'working', false],
    ['done', 'watching', false],
    ['unknown', 'starting', false],
    ['done', 'unknown', false],
  ])('%s → %s changes the status; unread is %s', (from, to, unread) => {
    const result = applyVerdict(record(from, !unread), verdictFor(to), clock.now());
    expect(result).toEqual({
      outcome: 'changed',
      record: { ...record(to, unread), updatedAt: 1000 },
    });
  });

  it('a change to a non-lighting status clears a lit tab the user has not viewed', () => {
    const result = applyVerdict(record('done', true), { status: 'working' }, clock.now());
    expect(result.record.unread).toBe(false);
  });

  it('the same status and detail is a no-op that keeps the record', () => {
    const before = record('done', true);
    expect(applyVerdict(before, { status: 'done' }, clock.now())).toEqual({
      outcome: 'same',
      record: before,
    });
    expect(applyVerdict(before, { status: 'done' }, clock.now()).record).toBe(before);
  });

  it('the same Failed with a new reason updates the reason but does not light up again', () => {
    const before = record('failed', false);
    expect(applyVerdict(before, { status: 'failed', reason: 'usage-limit' }, clock.now())).toEqual({
      outcome: 'changed',
      record: { ...before, failureReason: 'usage-limit', updatedAt: 1000 },
    });
  });

  it('the same Unknown with a new cause updates the cause', () => {
    const before = record('unknown', false);
    expect(applyVerdict(before, { status: 'unknown', cause: 'unloaded' }, clock.now())).toEqual({
      outcome: 'changed',
      record: { ...before, unknownCause: 'unloaded', updatedAt: 1000 },
    });
  });

  it('the same Failed with the same reason is a no-op', () => {
    const before = record('failed', true);
    expect(applyVerdict(before, verdictFor('failed'), clock.now()).outcome).toBe('same');
  });

  it.each<VerdictStatus>(['done', 'stopped'])(
    'Idle absorbs %s, so a viewed tab does not light up again',
    (to) => {
      const before = record('idle');
      const result = applyVerdict(before, verdictFor(to), clock.now());
      expect(result).toEqual({ outcome: 'absorbed', record: before });
      expect(result.record).toBe(before);
    },
  );

  it('a move into Starting after the session has started is rejected and keeps the record', () => {
    const before = record('working');
    const result = applyVerdict(before, { status: 'starting' }, clock.now());
    expect(result).toEqual({ outcome: 'rejected', record: before });
    expect(result.record).toBe(before);
  });

  it('leaving Failed or Unknown drops their detail', () => {
    expect(applyVerdict(record('failed'), { status: 'working' }, clock.now()).record).toMatchObject(
      {
        status: 'working',
        failureReason: null,
        unknownCause: null,
      },
    );
    expect(applyVerdict(record('unknown'), { status: 'done' }, clock.now()).record).toMatchObject({
      status: 'done',
      failureReason: null,
      unknownCause: null,
    });
  });
});
