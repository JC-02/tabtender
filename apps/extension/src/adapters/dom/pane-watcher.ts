// Watches the session pane, and only the pane, for the content script. The document is observed for
// added and removed nodes alone, to find the pane when it appears; the pane itself is observed for every
// change, and read into a snapshot unless the change can't alter one. A streaming reply changes text and
// styles in the conversation many times a second, and a long pane takes a millisecond or two to read. Clicks on the provider's Stop control inside the pane are recorded in
// the capture phase, before the page can stop them from spreading.

import type { PageSnapshot, WatchScope } from '@tabtender/core';
import { LABELS, LIVE_REGIONS, readPane } from './pane-reader.ts';

// Text is read only from these; class and style changes never change a snapshot.
const TEXT_SOURCES = `${LIVE_REGIONS}, ${LABELS}`;
const COSMETIC = new Set(['class', 'style']);

const elementOf = (node: Node) =>
  node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;

/** Whether a change could alter the snapshot: markers come and go with elements and attributes. */
const matters = (record: MutationRecord) =>
  record.type === 'attributes'
    ? !COSMETIC.has(record.attributeName as string)
    : [...record.addedNodes, ...record.removedNodes].some(
        (node) => node.nodeType === Node.ELEMENT_NODE,
      ) || elementOf(record.target)?.closest(TEXT_SOURCES) != null;

interface PaneEvents {
  snapshot(snapshot: PageSnapshot): void;
  stopClicked(): void;
}

/** Starts watching; returns a function that stops. */
export function watchPane(document: Document, scope: WatchScope, on: PaneEvents): () => void {
  let pane: Element | null = null;
  const read = () => on.snapshot(readPane(pane as Element, scope));
  const paneObserver = new MutationObserver((records) => {
    if (records.some(matters)) read();
  });

  const find = () => {
    if (pane?.isConnected) return;
    paneObserver.disconnect();
    pane = document.querySelector(scope.paneSelector);
    if (pane === null) return;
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
    paneObserver.disconnect();
    document.removeEventListener('click', click, true);
  };
}
