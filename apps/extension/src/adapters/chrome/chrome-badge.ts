// The Badge port on Chrome's toolbar icon. Chrome keeps a badge globally or per tab, not per window, so a
// window's badge is set on each of its tabs: whichever tab is active, the toolbar shows that window's count.

import type { Attention, Badge } from '@tabtender/core';
import { browser } from 'wxt/browser';
import { badgeLook } from '../../views/badge.ts';

export class ChromeBadge implements Badge {
  async show(windowId: number, attention: Attention): Promise<void> {
    const { text, background, color } = badgeLook(attention);
    const tabs = await browser.tabs.query({ windowId });
    await Promise.all(
      // A badge set without a tab id would be the global one, shown in every window.
      tabs.flatMap(({ id: tabId }) =>
        tabId === undefined
          ? []
          : Promise.all([
              browser.action.setBadgeText({ tabId, text }),
              background === undefined
                ? undefined
                : browser.action.setBadgeBackgroundColor({ tabId, color: background }),
              color === undefined ? undefined : browser.action.setBadgeTextColor({ tabId, color }),
            ]),
      ),
    );
  }
}
