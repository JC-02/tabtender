// The TabControl port on Chrome. Keeping a session tab loaded stops Memory Saver from unloading it, so
// it keeps reporting; a tab that leaves the sessions is released. It changes nothing in the page or
// its session.

import type { TabControl } from '@tabtender/core';
import { browser } from 'wxt/browser';

export class ChromeTabControl implements TabControl {
  keepLoaded(tabId: number): Promise<void> {
    return setAutoDiscardable(tabId, false);
  }

  release(tabId: number): Promise<void> {
    return setAutoDiscardable(tabId, true);
  }
}

async function setAutoDiscardable(tabId: number, autoDiscardable: boolean): Promise<void> {
  // The tab may have closed in the meantime.
  await browser.tabs.update(tabId, { autoDiscardable }).catch(() => undefined);
}
