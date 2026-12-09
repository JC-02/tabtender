import { describe, expect, it, vi } from 'vitest';
import {
  FakeBadge,
  FakeClock,
  FakeTabControl,
  FakeTabPresenter,
  InMemoryMessageBus,
  InMemorySessionStore,
  sessionData,
  sessionRecord,
  signals,
} from './fake-browser.ts';

const record = (tabId: number, windowId: number) => sessionRecord({ tabId, windowId });

describe('FakeClock', () => {
  it('starts where told, can be set and advanced', () => {
    const clock = new FakeClock(100);
    expect(clock.now()).toBe(100);
    clock.advance(50);
    expect(clock.now()).toBe(150);
    clock.set(7);
    expect(clock.now()).toBe(7);
  });

  it('starts at zero by default', () => {
    expect(new FakeClock().now()).toBe(0);
  });
});

describe('InMemorySessionStore', () => {
  it('puts, gets, lists by window and removes records', async () => {
    const store = new InMemorySessionStore();
    await store.put(record(1, 10));
    await store.put(record(2, 10));
    await store.put(record(3, 20));
    expect(await store.get(1)).toEqual(record(1, 10));
    expect((await store.listByWindow(10)).map((r) => r.tabId)).toEqual([1, 2]);
    await store.remove(1);
    expect(await store.get(1)).toBeUndefined();
    expect((await store.listByWindow(10)).map((r) => r.tabId)).toEqual([2]);
  });

  it('replaces a record with the same tab id, such as a tab moved to another window', async () => {
    const store = new InMemorySessionStore();
    await store.put(record(1, 10));
    await store.put(record(1, 20));
    expect(await store.listByWindow(10)).toEqual([]);
    expect(await store.listByWindow(20)).toEqual([record(1, 20)]);
  });
});

describe('FakeBadge', () => {
  it('remembers the latest attention per window', async () => {
    const badge = new FakeBadge();
    await badge.show(1, { count: 2, status: 'done' });
    await badge.show(1, { count: 0, status: null });
    await badge.show(2, { count: 5, status: 'needs-input' });
    expect(badge.shown).toEqual(
      new Map([
        [1, { count: 0, status: null }],
        [2, { count: 5, status: 'needs-input' }],
      ]),
    );
  });
});

describe('FakeTabControl', () => {
  it('remembers the tabs it was asked to keep loaded, until released', async () => {
    const tabs = new FakeTabControl();
    await tabs.keepLoaded(3);
    await tabs.keepLoaded(3);
    await tabs.keepLoaded(4);
    expect(tabs.kept).toEqual(new Set([3, 4]));
    await tabs.release(3);
    expect(tabs.kept).toEqual(new Set([4]));
  });
});

describe('FakeTabPresenter', () => {
  it('records what was shown and whether the original tab was restored', () => {
    const presenter = new FakeTabPresenter();
    expect(presenter.shown).toBeNull();
    expect(presenter.restored).toBe(false);
    presenter.show({ title: 'Fix login', status: 'done', lit: true });
    expect(presenter.shown).toEqual({ title: 'Fix login', status: 'done', lit: true });
    expect(presenter.restored).toBe(false);
    presenter.restore();
    expect(presenter.shown).toBeNull();
    expect(presenter.restored).toBe(true);
    presenter.show({ title: 'Fix login', status: 'idle', lit: false });
    expect(presenter.restored).toBe(false);
  });
});

describe('InMemoryMessageBus', () => {
  it('delivers each message to every subscriber until it unsubscribes', async () => {
    const bus = new InMemoryMessageBus<{ type: 'ping'; n: number }>();
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = bus.subscribe(first);
    bus.subscribe(second);
    await bus.send({ type: 'ping', n: 1 });
    stopFirst();
    await bus.send({ type: 'ping', n: 2 });
    expect(first.mock.calls).toEqual([[{ type: 'ping', n: 1 }]]);
    expect(second.mock.calls).toEqual([[{ type: 'ping', n: 1 }], [{ type: 'ping', n: 2 }]]);
    expect(bus.sent).toEqual([
      { type: 'ping', n: 1 },
      { type: 'ping', n: 2 },
    ]);
  });
});

describe('sessionRecord', () => {
  it('builds a plain Working record by default', () => {
    expect(sessionRecord()).toEqual({
      tabId: 1,
      windowId: 1,
      provider: 'claude-code',
      sessionId: 'session_1',
      title: '<title>',
      repo: null,
      branch: null,
      environment: null,
      status: 'working',
      unknownCause: null,
      failureReason: null,
      statusBeforeUnknown: null,
      unread: false,
      statusLine: null,
      updatedAt: 0,
    });
  });

  it('gives Failed and Unknown their default detail', () => {
    expect(sessionRecord({ status: 'failed' })).toMatchObject({
      failureReason: 'platform',
      unknownCause: null,
    });
    expect(sessionRecord({ status: 'unknown' })).toMatchObject({
      failureReason: null,
      unknownCause: 'unmatched',
    });
  });

  it('takes overrides, detail included', () => {
    expect(
      sessionRecord({ status: 'unknown', unknownCause: 'unloaded', tabId: 7, unread: true }),
    ).toMatchObject({ status: 'unknown', unknownCause: 'unloaded', tabId: 7, unread: true });
  });
});

describe('signals', () => {
  it('is all false by default', () => {
    expect(signals()).toEqual({
      needsInput: false,
      stopButton: false,
      working: false,
      turnFinished: false,
      stopRequested: false,
      starting: false,
      turnFailed: false,
      usageLimit: false,
    });
  });

  it('applies overrides', () => {
    expect(signals({ working: true })).toMatchObject({ working: true, stopButton: false });
  });
});

describe('sessionData', () => {
  it('has a title and nothing else known by default', () => {
    expect(sessionData()).toEqual({
      sessionId: 'session_1',
      title: '<title>',
      repo: null,
      branch: null,
      environmentId: null,
      bucket: null,
      workerIdle: null,
      usageLimitReached: false,
      unread: false,
      statusLine: null,
    });
  });

  it('applies overrides', () => {
    expect(sessionData({ bucket: 'working', workerIdle: true })).toMatchObject({
      bucket: 'working',
      workerIdle: true,
      title: '<title>',
    });
  });
});
