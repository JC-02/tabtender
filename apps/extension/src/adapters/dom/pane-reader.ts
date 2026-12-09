// Reads the session pane into a PageSnapshot. Only the pane is read (never the sidebar, where other
// sessions' rows live), and only through the adapter's selectors and standard accessibility markup.

import type { PageSnapshot, WatchScope } from '@tabtender/core';

const text = (element: Element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim();

const texts = (pane: Element, selector: string, read: (element: Element) => string) =>
  Array.from(pane.querySelectorAll(selector), read).filter(Boolean);

export function readPane(pane: Element, scope: WatchScope, stopClicked: boolean): PageSnapshot {
  return {
    markers: scope.markers
      .filter(({ selector }) => pane.querySelector(selector) !== null)
      .map(({ name }) => name),
    liveRegionTexts: texts(pane, '[aria-live]', text),
    labels: texts(
      pane,
      'button, [role="status"]',
      (element) => element.getAttribute('aria-label') || text(element),
    ),
    stopClicked,
  };
}
