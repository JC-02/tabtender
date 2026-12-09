// Watches the session pane, and only the pane, for the content script. The document is observed for
// added and removed nodes alone, to find the pane when it appears; the pane itself is observed for every
// change and read into a snapshot. Clicks on the provider's Stop control inside the pane are recorded in
// the capture phase, before the page can stop them from spreading.

import type { PageSnapshot, WatchScope } from '@tabtender/core';
import { readPane } from './pane-reader.ts';

export interface PaneEvents {
  snapshot(snapshot: PageSnapshot): void;
  stopClicked(): void;
  /** The pane left the page, e.g. on navigation away from the session. */
  paneGone(): void;
}

/** Starts watching; returns a function that stops. */
export function watchPane(document: Document, scope: WatchScope, on: PaneEvents): () => void {
  let pane: Element | null = null;
  const read = () => on.snapshot(readPane(pane as Element, scope));
  const paneObserver = new MutationObserver(read);

  const find = () => {
    if (pane?.isConnected) return;
    const found = document.querySelector(scope.paneSelector);
    if (found === null && pane === null) return;
    paneObserver.disconnect();
    pane = found;
    if (pane === null) {
      on.paneGone();
      return;
    }
    paneObserver.observe(pane, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
    read();
  };

  const documentObserver = new MutationObserver(find);
  documentObserver.observe(document.documentElement, { subtree: true, childList: true });

  const click = (event: Event) => {
    const target = event.target;
    if (target instanceof Element && pane?.contains(target) && target.closest(scope.stopSelector)) {
      on.stopClicked();
    }
  };
  document.addEventListener('click', click, true);

  find();
  return () => {
    documentObserver.disconnect();
    paneObserver?.disconnect();
    document.removeEventListener('click', click, true);
  };
}
