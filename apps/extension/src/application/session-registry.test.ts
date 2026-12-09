import type { SessionRecord, TabPresentation } from '@tabtender/core';
import {
  FakeBadge,
  FakeClock,
  FakeTabControl,
  InMemorySessionStore,
} from '@tabtender/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { AttentionService } from './attention-service.ts';
import { SessionRegistry } from './session-registry.ts';

const SESSION = 'https://agent.test/s/1';
const provider = {
  id: 'fake',
  isSessionPage: (url: string) => url.startsWith('https://agent.test/s/'),
};

const done: TabPresentation = { title: 'Fix the login redirect', status: 'done', lit: true };
const working: TabPresentation = { title: 'Fix the login redirect', status: 'working', lit: false };
const asking: TabPresentation = { title: 'Add a settings page', status: 'needs-input', lit: true };

function setup() {
  const store = new InMemorySessionStore();
  const badge = new FakeBadge();
  const tabs = new FakeTabControl();
  const clock = new FakeClock(1000);
  const registry = new SessionRegistry(
    [provider],
    store,
    tabs,
    new AttentionService(store, badge),
    clock,
  );
  const tab = (tabId: number, windowId = 1, url = SESSION) => ({ tabId, windowId, url });
  const record = (tabId: number) => store.get(tabId);
  const count = (windowId: number) => badge.shown.get(windowId)?.count;
  return { store, badge, tabs, clock, registry, tab, record, count };
}

describe('SessionRegistry: reports from tabs', () => {
  it('records a session tab with what it shows, keeps it loaded and counts it in its window', async () => {
    const { registry, tab, record, tabs, badge } = setup();
    await registry.report(tab(1), done);
    expect(await record(1)).toMatchObject<Partial<SessionRecord>>({
      tabId: 1,
      windowId: 1,
      provider: 'fake',
      title: 'Fix the login redirect',
      status: 'done',
      unread: true,
      statusBeforeUnknown: null,
      updatedAt: 1000,
    });
    expect(tabs.kept).toEqual(new Set([1]));
    expect(badge.shown.get(1)).toEqual({ count: 1, status: 'done' });
  });

  it('keeps a tab loaded only on its first report', async () => {
    const { registry, tab, tabs } = setup();
    const keepLoaded = vi.spyOn(tabs, 'keepLoaded');
    await registry.report(tab(1), working);
    await registry.report(tab(1), done);
    expect(keepLoaded).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('updates the record as the tab changes, and a viewed tab stops counting', async () => {
    const { registry, tab, record, clock, count } = setup();
    await registry.report(tab(1), done);
    clock.advance(500);
    await registry.report(tab(1), { ...done, status: 'idle', lit: false });
    expect(await record(1)).toMatchObject({ status: 'idle', unread: false, updatedAt: 1500 });
    expect(count(1)).toBe(0);
  });

  it('remembers what a lit tab showed while it reports Unknown, so it keeps counting', async () => {
    const { registry, tab, record, count, badge } = setup();
    await registry.report(tab(1), asking);
    await registry.report(tab(1), { ...asking, status: 'unknown' });
    await registry.report(tab(1), { ...asking, status: 'unknown' });
    expect(await record(1)).toMatchObject({
      status: 'unknown',
      unknownCause: 'unmatched',
      statusBeforeUnknown: 'needs-input',
    });
    expect(count(1)).toBe(1);
    expect(badge.shown.get(1)?.status).toBe('needs-input');
    await registry.report(tab(1), working);
    expect(await record(1)).toMatchObject({
      status: 'working',
      unknownCause: null,
      statusBeforeUnknown: null,
    });
  });

  it('a first report of Unknown has nothing before it', async () => {
    const { registry, tab, record } = setup();
    await registry.report(tab(1), { ...working, status: 'unknown' });
    expect(await record(1)).toMatchObject({ status: 'unknown', statusBeforeUnknown: null });
  });

  it('drops the tab when it leaves its session, and lets Chrome unload it again', async () => {
    const { registry, tab, record, count, tabs } = setup();
    await registry.report(tab(1), done);
    await registry.report(tab(1), null);
    expect(await record(1)).toBeUndefined();
    expect(count(1)).toBe(0);
    expect(tabs.kept.size).toBe(0);
  });

  it('ignores reports from pages no provider knows as a session', async () => {
    const { registry, tab, record, tabs } = setup();
    await registry.report(tab(1, 1, 'https://example.com/'), done);
    expect(await record(1)).toBeUndefined();
    expect(tabs.kept.size).toBe(0);
  });

  it('moves a record that a report says is now in another window', async () => {
    const { registry, tab, record, count } = setup();
    await registry.report(tab(1, 1), done);
    await registry.report(tab(1, 2), done);
    expect((await record(1))?.windowId).toBe(2);
    expect(count(1)).toBe(0);
    expect(count(2)).toBe(1);
  });
});

describe('SessionRegistry: tab events', () => {
  it('recounts a window on request, in turn with the other events', async () => {
    const { registry, tab, badge } = setup();
    const recount = registry.recount(1);
    const report = registry.report(tab(1), done);
    await Promise.all([recount, report]);
    expect(badge.shown.get(1)).toEqual({ count: 1, status: 'done' });
  });

  it('gives the window a tab moved into its badge, even a tab it does not track', async () => {
    const { registry, badge } = setup();
    await registry.attached(9, 2);
    expect(badge.shown.get(2)).toEqual({ count: 0, status: null });
  });

  it('drops a closed tab from its window', async () => {
    const { registry, tab, record, count } = setup();
    await registry.report(tab(1), done);
    await registry.report(tab(2), asking);
    await registry.closed(1);
    expect(await record(1)).toBeUndefined();
    expect(count(1)).toBe(1);
  });

  it('moves the count with a tab moved to another window', async () => {
    const { registry, tab, record, count } = setup();
    await registry.report(tab(1, 1), done);
    await registry.attached(1, 2);
    expect((await record(1))?.windowId).toBe(2);
    expect(count(1)).toBe(0);
    expect(count(2)).toBe(1);
  });

  it('follows a tab that Chrome replaced with another, keeps it loaded and gives it the badge', async () => {
    const { registry, tab, record, count, tabs, badge } = setup();
    await registry.report(tab(1), done);
    const show = vi.spyOn(badge, 'show');
    await registry.replaced(7, 1);
    expect(show).toHaveBeenCalledExactlyOnceWith(1, { count: 1, status: 'done' });
    expect(tabs.kept).toEqual(new Set([1, 7]));
    expect(await record(1)).toBeUndefined();
    expect(await record(7)).toMatchObject({ tabId: 7, status: 'done', unread: true });
    expect(count(1)).toBe(1);
  });

  it('shows a discarded tab as Unknown (unloaded) and keeps counting it if it was lit', async () => {
    const { registry, tab, record, count, clock } = setup();
    await registry.report(tab(1), done);
    clock.advance(10);
    await registry.discarded(1);
    expect(await record(1)).toMatchObject({
      status: 'unknown',
      unknownCause: 'unloaded',
      statusBeforeUnknown: 'done',
      unread: true,
      updatedAt: 1010,
    });
    expect(count(1)).toBe(1);
  });

  it('drops a tab that navigated away from session pages', async () => {
    const { registry, tab, record, count, tabs } = setup();
    await registry.report(tab(1), done);
    await registry.navigated(1, 'https://agent.test/s/2');
    expect(await record(1)).toBeDefined();
    await registry.navigated(1, 'https://example.com/');
    expect(await record(1)).toBeUndefined();
    expect(count(1)).toBe(0);
    expect(tabs.kept.size).toBe(0);
  });

  it('ignores events for tabs it does not track', async () => {
    const { registry, badge } = setup();
    await registry.closed(9);
    await registry.replaced(8, 9);
    await registry.discarded(9);
    await registry.navigated(9, 'https://example.com/');
    expect(badge.shown.size).toBe(0);
  });

  it('handles events one at a time, so overlapping events see each other', async () => {
    const { registry, tab, record, count } = setup();
    await Promise.all([registry.report(tab(1, 1), done), registry.attached(1, 2)]);
    expect((await record(1))?.windowId).toBe(2);
    expect(count(2)).toBe(1);
    expect(count(1)).toBe(0);
  });

  it('keeps handling events after one fails', async () => {
    const { registry, tab, record, store } = setup();
    vi.spyOn(store, 'put').mockRejectedValueOnce(new Error('storage full'));
    await expect(registry.report(tab(1), done)).rejects.toThrow('storage full');
    await registry.report(tab(1), done);
    expect(await record(1)).toBeDefined();
  });

  it('recounts only when the change can move the badge', async () => {
    const { registry, tab, badge } = setup();
    await registry.report(tab(1), done);
    const show = vi.spyOn(badge, 'show');
    await registry.report(tab(1), { ...done, title: 'Renamed' });
    await registry.discarded(1);
    expect(show).not.toHaveBeenCalled();
    await registry.report(tab(1), { ...done, status: 'idle', lit: false });
    expect(show).toHaveBeenCalledOnce();
  });

  it('merges recounts of a window that are waiting their turn', async () => {
    const { registry, badge } = setup();
    const show = vi.spyOn(badge, 'show');
    await Promise.all([registry.recount(1), registry.recount(1), registry.recount(2)]);
    expect(show).toHaveBeenCalledTimes(2);
    await registry.recount(1);
    expect(show).toHaveBeenCalledTimes(3);
  });
});
