// Reads the toolbar badge and drives tabs and windows through Chrome's own APIs, from the extension's
// service worker. A window's badge is set on each of its tabs, so any tab of the window shows it.

import type { BrowserContext, Page, Worker } from '@playwright/test';
import { SESSION_URL } from './mock-session';

declare const chrome: typeof import('wxt/browser').Browser;

/**
 * Opens the mock session as its own tab with a distinct URL, in a new window or the one given. The tab is
 * opened by Playwright, so the mock routing covers it, then moved into place with Chrome's own API.
 */
export async function openSession(
  context: BrowserContext,
  worker: Worker,
  name: string,
  windowId?: number,
): Promise<{ tab: Page; tabId: number; windowId: number }> {
  const url = `${SESSION_URL}?tab=${name}`;
  const tab = await context.newPage();
  await tab.goto(url);
  const placed = await worker.evaluate(
    async ({ url, windowId }) => {
      const tabs = await chrome.tabs.query({});
      const tabId = tabs.find((candidate) => candidate.url === url)?.id as number;
      if (windowId !== undefined) {
        await chrome.tabs.move(tabId, { windowId, index: -1 });
        await chrome.tabs.update(tabId, { active: true });
        return { tabId, windowId };
      }
      const window = await chrome.windows.create({ tabId });
      return { tabId, windowId: window?.id as number };
    },
    { url, windowId },
  );
  return { tab, ...placed };
}

/**
 * The count on the toolbar icon in that window, whichever tab is in front; '' when there is none. Every
 * tab of the window must show the same count, including tabs opened, loaded or moved in later.
 */
export async function badge(worker: Worker, windowId: number): Promise<string> {
  const texts = await worker.evaluate(async (windowId) => {
    const tabs = await chrome.tabs.query({ windowId });
    return Promise.all(tabs.map((tab) => chrome.action.getBadgeText({ tabId: tab.id })));
  }, windowId);
  const shown = new Set(texts);
  return shown.size === 1 ? (texts[0] as string) : `tabs disagree: ${texts.join(', ')}`;
}

export function moveTab(worker: Worker, tabId: number, windowId: number): Promise<unknown> {
  return worker.evaluate(
    ({ tabId, windowId }) => chrome.tabs.move(tabId, { windowId, index: -1 }),
    {
      tabId,
      windowId,
    },
  );
}

export function closeTab(worker: Worker, tabId: number): Promise<void> {
  return worker.evaluate((tabId) => chrome.tabs.remove(tabId), tabId);
}

/**
 * Unloads the tab, as Chrome's Memory Saver does; it can't be the active tab. Chrome may swap in a tab with
 * a new id for it, so this returns the id the unloaded tab has now.
 */
export function discardTab(worker: Worker, tabId: number): Promise<number> {
  return worker.evaluate(async (tabId) => (await chrome.tabs.discard(tabId))?.id as number, tabId);
}

export function tabInfo(worker: Worker, tabId: number) {
  return worker.evaluate(async (tabId) => {
    const { autoDiscardable, discarded } = await chrome.tabs.get(tabId);
    return { autoDiscardable, discarded };
  }, tabId);
}

/** The background's record for a tab, as kept in session storage. */
export function storedRecord(worker: Worker, tabId: number) {
  return worker.evaluate(
    async (key) => (await chrome.storage.session.get(key))[key],
    `tab:${tabId}`,
  );
}
