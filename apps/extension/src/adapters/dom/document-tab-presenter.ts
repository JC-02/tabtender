// Shows the session's title and status icon in the tab itself (the TabPresenter port). The page keeps
// its own title and icon links: we write over them and put back the page's latest values when Unknown
// (icon only) or when the tab leaves the session. A MutationObserver on <head> alone re-applies ours
// when the page rewrites them. Working's dots are the only timer in the tab: one step a second, never
// with reduced motion (apps/extension/src/entrypoints/AGENTS.md).

import type { TabPresentation, TabPresenter } from '@tabtender/core';
import { faviconUrl } from '../../views/favicon.ts';

type Timers = Pick<typeof globalThis, 'setInterval' | 'clearInterval'>;

const ICONS = 'link[rel~="icon"]';
const STEP_MS = 1000;

export class DocumentTabPresenter implements TabPresenter {
  #shown: TabPresentation | null = null;
  #dot = 0;
  #timer: ReturnType<typeof setInterval> | null = null;
  /** The page's own title and icon hrefs, kept up to date while ours are shown. */
  #pageTitle = '';
  readonly #pageIcons = new Map<Element, string | null>();
  #ownIcon: HTMLLinkElement | null = null;
  readonly #observer: MutationObserver;

  constructor(
    private readonly document: Document,
    private readonly timers: Timers,
    private readonly reducedMotion: () => boolean,
  ) {
    this.#observer = new MutationObserver(() => this.#apply());
  }

  show(presentation: TabPresentation): void {
    if (this.#shown === null) {
      this.#pageTitle = this.document.title;
      this.#observer.observe(this.document.head, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['href', 'rel'],
      });
    }
    this.#shown = presentation;
    if (presentation.status !== 'working') {
      this.#stopTimer();
    } else if (this.#timer === null && !this.reducedMotion()) {
      this.#dot = 0;
      this.#timer = this.timers.setInterval(() => {
        this.#dot = (this.#dot + 1) % 3;
        this.#apply();
      }, STEP_MS);
    }
    this.#apply();
  }

  restore(): void {
    if (this.#shown === null) return;
    this.#stopTimer();
    // A page change not yet reported still counts: note the page's latest values before giving them back.
    if (this.#observer.takeRecords().length > 0) this.#apply();
    this.#observer.disconnect();
    this.#shown = null;
    this.document.title = this.#pageTitle;
    this.#restoreIcons();
  }

  #stopTimer(): void {
    if (this.#timer !== null) this.timers.clearInterval(this.#timer);
    this.#timer = null;
  }

  /** Writes ours over whatever the page has now, remembering the page's values first. */
  #apply(): void {
    // Only runs while something is shown: restore() stops the timer and the observer before clearing it.
    const shown = this.#shown as TabPresentation;
    if (this.document.title !== shown.title) {
      this.#pageTitle = this.document.title;
      this.document.title = shown.title;
    }
    const url = faviconUrl(shown.status, shown.lit, this.#dot);
    if (url === null) this.#restoreIcons();
    else this.#setIcons(url);
    // Our own writes are not page changes: don't run again for them.
    this.#observer.takeRecords();
  }

  #setIcons(url: string): void {
    const links = Array.from(this.document.head.querySelectorAll(ICONS));
    if (links.length === 0) {
      this.#ownIcon = this.document.createElement('link');
      this.#ownIcon.rel = 'icon';
      this.document.head.append(this.#ownIcon);
      links.push(this.#ownIcon);
    }
    for (const link of links) {
      const href = link.getAttribute('href');
      if (href === url) continue;
      if (link !== this.#ownIcon) this.#pageIcons.set(link, href);
      link.setAttribute('href', url);
    }
  }

  #restoreIcons(): void {
    for (const [link, href] of this.#pageIcons) {
      if (href === null) link.removeAttribute('href');
      else link.setAttribute('href', href);
    }
    this.#pageIcons.clear();
    this.#ownIcon?.remove();
    this.#ownIcon = null;
  }
}
