// The Badge port on Chrome's toolbar icon. Chrome keeps a badge globally or per tab, not per window, so a
// window's badge is set on each of its tabs: whichever tab is active, the toolbar shows that window's count.

import type { Attention, Badge } from '@tabtender/core';
import { browser } from 'wxt/browser';
import { badgeLook } from '../../views/badge.ts';

export class ChromeBadge implements Badge {
  async show(windowId: number, attention: Attention): Promise<void> {
    const look = badgeLook(attention);
    // A badge set without a tab id would be the global one, shown in every window.
    const tabIds = (await browser.tabs.query({ windowId })).flatMap(({ id }) => id ?? []);
    await Promise.all(
      tabIds.flatMap((tabId) => [
        browser.action.setBadgeText({ tabId, text: look.text }),
        ...('background' in look
          ? [
              browser.action.setBadgeBackgroundColor({ tabId, color: look.background }),
              browser.action.setBadgeTextColor({ tabId, color: look.color }),
            ]
          : []),
      ]),
    );
  }
}
