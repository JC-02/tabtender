// The TabControl port on Chrome. Keeping a session tab loaded stops Memory Saver from unloading it, so
// it keeps reporting. It changes nothing in the page or its session.

import type { TabControl } from '@tabtender/core';
import { browser } from 'wxt/browser';

export class ChromeTabControl implements TabControl {
  async keepLoaded(tabId: number): Promise<void> {
    // The tab may have closed since it reported.
    await browser.tabs.update(tabId, { autoDiscardable: false }).catch(() => undefined);
  }
}
