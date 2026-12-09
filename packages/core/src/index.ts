// Public API of @tabtender/core: domain types and ports. Test fakes live at @tabtender/core/testing.

export type { RuleInput, Verdict, VerdictStatus } from './domain/rules.ts';
export { classify } from './domain/rules.ts';
export type {
  PlatformBucket,
  ProviderId,
  SessionData,
  SessionRecord,
} from './domain/session.ts';
export { PLATFORM_BUCKETS } from './domain/session.ts';
export type { PageSnapshot, Signals } from './domain/signals.ts';
export type { FailureReason, Status, UnknownCause } from './domain/status.ts';
export { isStatus, STATUSES, UNKNOWN_CAUSES } from './domain/status.ts';
export type { Applied, Outcome, Transition } from './domain/transitions.ts';
export { applyVerdict, TRANSITIONS } from './domain/transitions.ts';
export { lightsUp, viewTab } from './domain/unread.ts';
export type { Badge } from './ports/badge.ts';
export type { Clock } from './ports/clock.ts';
export type { MessageBus, Unsubscribe } from './ports/message-bus.ts';
export type { ProviderAdapter, WatchScope } from './ports/provider-adapter.ts';
export type { SessionStore } from './ports/session-store.ts';
export type { TabPresentation, TabPresenter } from './ports/tab-presenter.ts';
