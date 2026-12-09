// The SessionStore port on chrome.storage.session: it outlives the service worker stopping, and is
// cleared when the browser closes, as tab ids are. One key per tab, so a write touches only its own tab.

import type { SessionRecord, SessionStore } from '@tabtender/core';
import { browser } from 'wxt/browser';

const PREFIX = 'tab:';
const key = (tabId: number) => `${PREFIX}${tabId}`;

export class ChromeSessionStore implements SessionStore {
  async get(tabId: number): Promise<SessionRecord | undefined> {
    const stored = await browser.storage.session.get(key(tabId));
    return stored[key(tabId)] as SessionRecord | undefined;
  }

  async put(record: SessionRecord): Promise<void> {
    await browser.storage.session.set({ [key(record.tabId)]: record });
  }

  async remove(tabId: number): Promise<void> {
    await browser.storage.session.remove(key(tabId));
  }

  async listByWindow(windowId: number): Promise<SessionRecord[]> {
    const stored = await browser.storage.session.get(null);
    return Object.entries(stored)
      .filter(([name]) => name.startsWith(PREFIX))
      .map(([, record]) => record as SessionRecord)
      .filter((record) => record.windowId === windowId);
  }
}
