// Reads the session pane into a PageSnapshot. Only the pane is read (never the sidebar, where other
// sessions' rows live), and only through the adapter's selectors and standard accessibility markup.

import type { PageSnapshot, WatchScope } from '@tabtender/core';

// The provider's capture snippets read the pane the same way (pane-reader.test.ts checks Claude Code's).
export const LIVE_REGIONS = '[aria-live]';
export const LABELS = 'button, [role="status"]';

const text = (element: Element) => element.textContent.replace(/\s+/g, ' ').trim();

const texts = (pane: Element, selector: string, read: (element: Element) => string) =>
  Array.from(pane.querySelectorAll(selector), read).filter(Boolean);

/** What the pane shows now. A Stop click is an event, not something on screen: the caller records it. */
export function readPane(pane: Element, scope: WatchScope): PageSnapshot {
  return {
    markers: scope.markers
      .filter(({ selector }) => pane.querySelector(selector) !== null)
      .map(({ name }) => name),
    liveRegionTexts: texts(pane, LIVE_REGIONS, text),
    labels: texts(pane, LABELS, (element) => element.getAttribute('aria-label') || text(element)),
    stopClicked: false,
  };
}
