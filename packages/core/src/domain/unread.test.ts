import { describe, expect, it } from 'vitest';
import { FakeClock } from '../testing/fake-browser.ts';
import type { SessionRecord } from './session.ts';
import { STATUSES, type Status } from './status.ts';
import { lightsUp, viewTab } from './unread.ts';

const record = (status: Status, unread: boolean): SessionRecord => ({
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
  statusBeforeUnknown: null,
  unread,
  statusLine: null,
  updatedAt: 0,
});

describe('lightsUp', () => {
  it.each<readonly [Status, boolean]>([
    ['needs-input', true],
    ['done', true],
    ['stopped', true],
    ['failed', true],
    ['starting', false],
    ['working', false],
    ['watching', false],
    ['idle', false],
    ['unknown', false],
  ])('%s → %s', (status, lit) => {
    expect(lightsUp(status)).toBe(lit);
  });

  it('covers every status', () => {
    expect(STATUSES.filter(lightsUp)).toEqual(['needs-input', 'done', 'stopped', 'failed']);
  });
});

describe('viewTab', () => {
  const clock = new FakeClock(500);

  it.each<readonly [Status, Status]>([
    ['done', 'idle'],
    ['stopped', 'idle'],
    ['needs-input', 'needs-input'],
    ['failed', 'failed'],
  ])('a lit %s is cleared and becomes %s', (status, after) => {
    expect(viewTab(record(status, true), clock.now())).toEqual({
      ...record(after, false),
      unknownCause: null,
      failureReason: after === 'failed' ? 'platform' : null,
      updatedAt: 500,
    });
  });

  it('a viewed Done that is no longer lit still becomes Idle', () => {
    expect(viewTab(record('done', false), clock.now())).toMatchObject({
      status: 'idle',
      unread: false,
      updatedAt: 500,
    });
  });

  it.each<Status>(['starting', 'working', 'watching', 'needs-input', 'idle', 'failed', 'unknown'])(
    'an unlit %s is returned unchanged',
    (status) => {
      const before = record(status, false);
      expect(viewTab(before, clock.now())).toBe(before);
    },
  );

  it.each<readonly [Status, boolean]>([
    ['done', true],
    ['stopped', false],
  ])(
    'viewing a briefly Unknown tab that was %s (lit %s) makes it come back Idle',
    (before, lit) => {
      const away = { ...record('unknown', lit), statusBeforeUnknown: before };
      expect(viewTab(away, clock.now())).toEqual({
        ...away,
        statusBeforeUnknown: 'idle',
        unread: false,
        updatedAt: 500,
      });
    },
  );

  it('viewing a briefly Unknown tab that was Working changes nothing', () => {
    const away = { ...record('unknown', false), statusBeforeUnknown: 'working' as const };
    expect(viewTab(away, clock.now())).toBe(away);
  });
});
