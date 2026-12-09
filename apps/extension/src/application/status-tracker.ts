// The tab's controller (Build plan, "Layers"): turns what the page shows into the tab's title and icon.
// Session data and pane snapshots go through the adapter, the status rules and the transition table;
// the presenter is called only when the title, status or light changes (Architecture, "Budgets").

import {
  applyVerdict,
  type Clock,
  classify,
  lightsUp,
  type PageSnapshot,
  type ProviderAdapter,
  type SessionData,
  type SessionRecord,
  type TabPresentation,
  type TabPresenter,
  type Verdict,
  viewTab,
} from '@tabtender/core';

export class StatusTracker {
  #record: SessionRecord | null = null;
  #session: SessionData | null = null;
  #snapshot: PageSnapshot | null = null;
  #stopClicked = false;
  #stopShown = false;
  #shown: TabPresentation | null = null;
  #page: string | null = null;
  #path: string | null = null;
  #onSession = true;

  constructor(
    private readonly adapter: ProviderAdapter,
    private readonly presenter: TabPresenter,
    private readonly clock: Clock,
  ) {}

  get record(): SessionRecord | null {
    return this.#record;
  }

  /** A copy of session data the page loaded, and the request it came from. */
  sessionData(body: unknown, requestUrl: string): void {
    if (!this.#onSession) return;
    if (this.#page !== null && !this.adapter.isSessionDataFor(requestUrl, this.#page)) return;
    const session = this.adapter.readSessionData(body);
    if (session === null) return;
    if (session.sessionId !== this.#session?.sessionId) {
      this.#record = null;
      this.#stopClicked = false;
    }
    this.#session = session;
    this.#update();
  }

  /** What the session pane shows now. */
  snapshot(snapshot: PageSnapshot): void {
    this.#snapshot = snapshot;
    this.#update();
  }

  /** The user clicked the provider's Stop control. It counts until the next turn starts. */
  stopClicked(): void {
    this.#stopClicked = true;
    this.#update();
  }

  /** The user viewed the tab: lit statuses go out, and a viewed Done or Stopped rests as Idle. */
  viewed(): void {
    if (this.#record === null) return;
    this.#record = viewTab(this.#record, this.clock.now());
    this.#present(this.#record);
  }

  /**
   * The page is going to another URL, in the app or on load. A new path is a new page: the tab gets its
   * own title and icon back until that page's session data arrives, and pages that aren't sessions are
   * left alone. The query and hash don't change the session.
   */
  navigating(url: string): void {
    const path = new URL(url).pathname;
    if (path === this.#path) return;
    this.#path = path;
    this.#page = url;
    this.#onSession = this.adapter.isSessionPage(url);
    this.#leave();
  }

  #leave(): void {
    // Only a tab that showed something gives it back, so a page load doesn't report leaving.
    if (this.#shown !== null) this.presenter.restore();
    this.#record = null;
    this.#session = null;
    this.#snapshot = null;
    this.#stopClicked = false;
    this.#stopShown = false;
    this.#shown = null;
  }

  #update(): void {
    const session = this.#session;
    const snapshot = this.#snapshot;
    if (session === null) return;
    // An empty pane hasn't rendered yet: reading it would make the first status a guess, and later it
    // counts as Unknown, so the record says what the tab shows.
    if (snapshot === null || snapshot.markers.length === 0) {
      if (this.#record === null) {
        this.#show({ title: session.title, status: 'unknown', lit: false });
        return;
      }
      this.#record = this.#apply(
        session,
        { status: 'unknown', cause: 'unmatched' },
        this.clock.now(),
      );
      this.#present(this.#record);
      return;
    }

    const read = () => this.adapter.readSignals({ ...snapshot, stopClicked: this.#stopClicked });
    let page = read();
    // A new turn starts when the Stop control comes back; a Stop click belongs to the turn before.
    if (page.stopButton && !this.#stopShown && this.#stopClicked) {
      this.#stopClicked = false;
      page = read();
    }
    this.#stopShown = page.stopButton;
    const verdict = classify({ unloaded: false, page, session });

    this.#record = this.#apply(session, verdict, this.clock.now());
    this.#present(this.#record);
  }

  #apply(session: SessionData, verdict: Verdict, now: number): SessionRecord {
    if (this.#record !== null) {
      return applyVerdict({ ...this.#record, title: session.title }, verdict, now).record;
    }
    // What the tab shows when first opened is not a change, so it lights only if the platform says it
    // is unread.
    const first = applyVerdict(this.#newRecord(session, now), verdict, now).record;
    return { ...first, unread: session.unread && lightsUp(first.status) };
  }

  #newRecord(session: SessionData, now: number): SessionRecord {
    return {
      // The tab and window ids come with the background registry (Build plan, step 4).
      tabId: 0,
      windowId: 0,
      provider: this.adapter.id,
      sessionId: session.sessionId,
      title: session.title,
      repo: session.repo,
      branch: session.branch,
      environment: session.environmentId,
      status: 'unknown',
      unknownCause: 'unmatched',
      failureReason: null,
      statusBeforeUnknown: null,
      unread: false,
      statusLine: session.statusLine,
      updatedAt: now,
    };
  }

  #present(record: SessionRecord): void {
    this.#show({ title: record.title, status: record.status, lit: record.unread });
  }

  #show(presentation: TabPresentation): void {
    const shown = this.#shown;
    if (
      shown !== null &&
      shown.title === presentation.title &&
      shown.status === presentation.status &&
      shown.lit === presentation.lit
    ) {
      return;
    }
    this.#shown = presentation;
    this.presenter.show(presentation);
  }
}
