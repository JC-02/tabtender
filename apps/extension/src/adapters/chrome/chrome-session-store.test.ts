import { sessionRecord } from '@tabtender/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { browser } from 'wxt/browser';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { ChromeSessionStore } from './chrome-session-store.ts';

describe('ChromeSessionStore', () => {
  beforeEach(() => fakeBrowser.reset());

  it('keeps records in session storage, which outlives the service worker but not the browser', async () => {
    const record = sessionRecord({ tabId: 4, windowId: 1, title: 'Fix the login redirect' });
    await new ChromeSessionStore().put(record);
    expect(await browser.storage.session.get('tab:4')).toEqual({ 'tab:4': record });
    expect(await new ChromeSessionStore().get(4)).toEqual(record);
  });

  it('has no record for an unknown tab, and removes one', async () => {
    const store = new ChromeSessionStore();
    expect(await store.get(4)).toBeUndefined();
    await store.put(sessionRecord({ tabId: 4 }));
    await store.remove(4);
    expect(await store.get(4)).toBeUndefined();
  });

  it("lists a window's records and nothing else in storage", async () => {
    const store = new ChromeSessionStore();
    await store.put(sessionRecord({ tabId: 1, windowId: 1 }));
    await store.put(sessionRecord({ tabId: 2, windowId: 2 }));
    await store.put(sessionRecord({ tabId: 3, windowId: 1 }));
    await browser.storage.session.set({ other: { windowId: 1 } });
    expect((await store.listByWindow(1)).map((record) => record.tabId).sort()).toEqual([1, 3]);
  });
});
