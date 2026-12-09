// The background's controller (Build plan, "Layers"): one record per session tab, grouped by window, kept
// in the SessionStore so it survives the service worker stopping. Tabs report what they show; Chrome's tab
// events move, replace, unload or drop them. Every change recounts the windows it touched.

import {
  applyVerdict,
  type Clock,
  type ProviderAdapter,
  type SessionRecord,
  type SessionStore,
  shownStatus,
  type TabControl,
  type TabPresentation,
} from '@tabtender/core';
import type { AttentionService } from './attention-service.ts';

type Provider = Pick<ProviderAdapter, 'id' | 'isSessionPage'>;

/** The tab a report came from, as the browser (not the tab) says. */
export interface ReportingTab {
  readonly tabId: number;
  readonly windowId: number;
  readonly url: string;
}

export class SessionRegistry {
  /** Events are handled one at a time, so each sees the store as the one before left it. */
  #queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly providers: readonly Provider[],
    private readonly store: SessionStore,
    private readonly tabs: TabControl,
    private readonly attention: AttentionService,
    private readonly clock: Clock,
  ) {}

  /** A tab reported what it shows, or null once it left its session. */
  report(tab: ReportingTab, shown: TabPresentation | null): Promise<void> {
    return this.#serial(async () => {
      const previous = await this.store.get(tab.tabId);
      const provider = this.providers.find((candidate) => candidate.isSessionPage(tab.url));
      if (shown === null || provider === undefined) return this.#drop(previous);
      if (previous === undefined) await this.tabs.keepLoaded(tab.tabId);
      const unknown = shown.status === 'unknown';
      await this.#put(previous, {
        ...(previous ?? blank(tab.tabId, provider.id)),
        windowId: tab.windowId,
        provider: provider.id,
        title: shown.title,
        status: shown.status,
        unread: shown.lit,
        unknownCause: unknown ? 'unmatched' : null,
        statusBeforeUnknown: unknown && previous !== undefined ? shownStatus(previous) : null,
        updatedAt: this.clock.now(),
      });
    });
  }

  closed(tabId: number): Promise<void> {
    return this.#serial(async () => this.#drop(await this.store.get(tabId)));
  }

  /** A tab, tracked or not, was moved into another window: it takes that window's badge. */
  attached(tabId: number, windowId: number): Promise<void> {
    return this.#serial(async () => {
      const record = await this.store.get(tabId);
      if (record === undefined) return this.attention.recount(windowId);
      await this.#put(record, { ...record, windowId });
    });
  }

  /** Sets the window's badge again, in turn with the events, so an older count never lands last. */
  recount(windowId: number): Promise<void> {
    return this.#serial(() => this.attention.recount(windowId));
  }

  /** Chrome swapped a tab for another (e.g. a prerendered page); the session moves with it. */
  replaced(addedTabId: number, removedTabId: number): Promise<void> {
    return this.#serial(async () => {
      const record = await this.store.get(removedTabId);
      if (record === undefined) return;
      await this.store.remove(removedTabId);
      await this.tabs.keepLoaded(addedTabId);
      await this.#put(record, { ...record, tabId: addedTabId });
    });
  }

  /** Chrome unloaded the tab: Unknown, and a lit tab keeps counting as what it showed (docs/adr/0030). */
  discarded(tabId: number): Promise<void> {
    return this.#serial(async () => {
      const record = await this.store.get(tabId);
      if (record === undefined) return;
      const verdict = { status: 'unknown', cause: 'unloaded' } as const;
      await this.#put(record, applyVerdict(record, verdict, this.clock.now()).record);
    });
  }

  /** The tab's URL changed; leaving every provider's session pages drops it. */
  navigated(tabId: number, url: string): Promise<void> {
    return this.#serial(async () => {
      if (this.providers.some((provider) => provider.isSessionPage(url))) return;
      await this.#drop(await this.store.get(tabId));
    });
  }

  #serial(task: () => Promise<void>): Promise<void> {
    const run = this.#queue.then(task);
    this.#queue = run.catch(() => {});
    return run;
  }

  async #put(previous: SessionRecord | undefined, record: SessionRecord): Promise<void> {
    await this.store.put(record);
    await this.attention.recount(record.windowId);
    if (previous !== undefined && previous.windowId !== record.windowId) {
      await this.attention.recount(previous.windowId);
    }
  }

  async #drop(record: SessionRecord | undefined): Promise<void> {
    if (record === undefined) return;
    await this.store.remove(record.tabId);
    await this.tabs.release(record.tabId);
    await this.attention.recount(record.windowId);
  }
}

function blank(tabId: number, provider: string): SessionRecord {
  return {
    tabId,
    windowId: 0,
    provider,
    sessionId: null,
    title: '',
    repo: null,
    branch: null,
    environment: null,
    status: 'unknown',
    unknownCause: null,
    failureReason: null,
    statusBeforeUnknown: null,
    unread: false,
    statusLine: null,
    updatedAt: 0,
  };
}
