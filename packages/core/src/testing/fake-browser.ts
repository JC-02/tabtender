// In-memory fakes of the browser ports, for application-layer tests. Never imported by production code
// (enforced by .dependency-cruiser.cjs).
import type { Attention } from '../domain/attention.ts';
import type { SessionData, SessionRecord } from '../domain/session.ts';
import type { Signals } from '../domain/signals.ts';
import type { Badge } from '../ports/badge.ts';
import type { Clock } from '../ports/clock.ts';
import type { MessageBus, Unsubscribe } from '../ports/message-bus.ts';
import type { SessionStore } from '../ports/session-store.ts';
import type { TabControl } from '../ports/tab-control.ts';
import type { TabPresentation, TabPresenter } from '../ports/tab-presenter.ts';

export class FakeClock implements Clock {
  constructor(private time = 0) {}
  now(): number {
    return this.time;
  }
  set(time: number): void {
    this.time = time;
  }
  advance(ms: number): void {
    this.time += ms;
  }
}

export class InMemorySessionStore implements SessionStore {
  private readonly records = new Map<number, SessionRecord>();
  async get(tabId: number): Promise<SessionRecord | undefined> {
    return this.records.get(tabId);
  }
  async put(record: SessionRecord): Promise<void> {
    this.records.set(record.tabId, record);
  }
  async remove(tabId: number): Promise<void> {
    this.records.delete(tabId);
  }
  async listByWindow(windowId: number): Promise<SessionRecord[]> {
    return [...this.records.values()].filter((record) => record.windowId === windowId);
  }
}

export class FakeBadge implements Badge {
  readonly shown = new Map<number, Attention>();

  async show(windowId: number, attention: Attention): Promise<void> {
    this.shown.set(windowId, attention);
  }
}

export class FakeTabControl implements TabControl {
  readonly kept = new Set<number>();

  async keepLoaded(tabId: number): Promise<void> {
    this.kept.add(tabId);
  }

  async release(tabId: number): Promise<void> {
    this.kept.delete(tabId);
  }
}

export class FakeTabPresenter implements TabPresenter {
  shown: TabPresentation | null = null;
  restored = false;
  show(presentation: TabPresentation): void {
    this.shown = presentation;
    this.restored = false;
  }
  restore(): void {
    this.shown = null;
    this.restored = true;
  }
}

export class InMemoryMessageBus<M> implements MessageBus<M> {
  readonly sent: M[] = [];
  private readonly handlers = new Set<(message: M) => void>();
  async send(message: M): Promise<void> {
    this.sent.push(message);
    for (const handler of this.handlers) handler(message);
  }
  subscribe(handler: (message: M) => void): Unsubscribe {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }
}

/** A session record for tests: Working by default; Failed and Unknown get a default detail. */
export function sessionRecord(overrides: Partial<SessionRecord> = {}): SessionRecord {
  const status = overrides.status ?? 'working';
  return {
    tabId: 1,
    windowId: 1,
    provider: 'claude-code',
    sessionId: 'session_1',
    title: '<title>',
    repo: null,
    branch: null,
    environment: null,
    status,
    unknownCause: status === 'unknown' ? 'unmatched' : null,
    failureReason: status === 'failed' ? 'platform' : null,
    statusBeforeUnknown: null,
    unread: false,
    statusLine: null,
    updatedAt: 0,
    ...overrides,
  };
}

/** Page signals for tests: all false unless overridden. */
export function signals(overrides: Partial<Signals> = {}): Signals {
  return {
    needsInput: false,
    stopButton: false,
    working: false,
    turnFinished: false,
    stopRequested: false,
    starting: false,
    turnFailed: false,
    usageLimit: false,
    ...overrides,
  };
}

/** Session data for tests: a title and nothing else known unless overridden. */
export function sessionData(overrides: Partial<SessionData> = {}): SessionData {
  return {
    sessionId: 'session_1',
    title: '<title>',
    repo: null,
    branch: null,
    environmentId: null,
    bucket: null,
    workerIdle: null,
    usageLimitReached: false,
    unread: false,
    statusLine: null,
    ...overrides,
  };
}
