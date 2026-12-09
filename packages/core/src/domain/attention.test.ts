import { describe, expect, it } from 'vitest';
import { sessionRecord } from '../testing/fake-browser.ts';
import { ATTENTION_ORDER, attentionOf, isLit } from './attention.ts';
import type { SessionRecord } from './session.ts';
import { STATUSES, type Status } from './status.ts';
import { applyVerdict } from './transitions.ts';
import { lightsUp } from './unread.ts';

const lit = (status: Status, overrides: Partial<SessionRecord> = {}) =>
  sessionRecord({ status, unread: true, ...overrides });

describe('isLit', () => {
  it.each(STATUSES.filter((status) => status !== 'unknown'))(
    'an unread %s is lit only if the status lights up',
    (status) => {
      expect(isLit(lit(status))).toBe(lightsUp(status));
    },
  );

  it('a viewed record is never lit', () => {
    expect(isLit(sessionRecord({ status: 'done', unread: false }))).toBe(false);
  });

  it('a discarded lit tab still counts as the status it had', () => {
    const discarded = applyVerdict(lit('done'), { status: 'unknown', cause: 'unloaded' }, 1).record;
    expect(discarded).toMatchObject({
      status: 'unknown',
      statusBeforeUnknown: 'done',
      unread: true,
    });
    expect(isLit(discarded)).toBe(true);
  });

  it('an Unknown that interrupted nothing, or a status that does not light, is not lit', () => {
    expect(isLit(lit('unknown'))).toBe(false);
    expect(isLit(lit('unknown', { statusBeforeUnknown: 'working' }))).toBe(false);
  });
});

describe('attentionOf', () => {
  it('lists the lit statuses in priority order: needs input, failed, stopped, done', () => {
    expect(ATTENTION_ORDER).toEqual(['needs-input', 'failed', 'stopped', 'done']);
    expect(STATUSES.filter(lightsUp).sort()).toEqual([...ATTENTION_ORDER].sort());
  });

  it('is empty with no lit tabs', () => {
    expect(attentionOf([])).toEqual({ count: 0, status: null });
    expect(
      attentionOf([sessionRecord({ status: 'working' }), sessionRecord({ status: 'idle' })]),
    ).toEqual({ count: 0, status: null });
  });

  it('counts the lit tabs and takes the highest-priority status', () => {
    expect(
      attentionOf([lit('done'), lit('stopped'), sessionRecord({ status: 'working' })]),
    ).toEqual({
      count: 2,
      status: 'stopped',
    });
    expect(attentionOf([lit('done'), lit('failed')])).toEqual({ count: 2, status: 'failed' });
    expect(attentionOf([lit('failed'), lit('needs-input'), lit('done')])).toEqual({
      count: 3,
      status: 'needs-input',
    });
    expect(attentionOf([lit('done'), lit('done')])).toEqual({ count: 2, status: 'done' });
  });

  it('counts a discarded lit tab as the status it had', () => {
    expect(attentionOf([lit('unknown', { statusBeforeUnknown: 'needs-input' })])).toEqual({
      count: 1,
      status: 'needs-input',
    });
  });
});
