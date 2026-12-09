// Public API of @tabtender/core: domain types and ports. Test fakes live at @tabtender/core/testing.

export type { Attention } from './domain/attention.ts';
export { attentionOf, litStatus } from './domain/attention.ts';
export type { RuleInput, Verdict, VerdictStatus } from './domain/rules.ts';
export { classify } from './domain/rules.ts';
export type {
  PlatformBucket,
  ProviderId,
  SessionData,
  SessionRecord,
} from './domain/session.ts';
export { isPlatformBucket, PLATFORM_BUCKETS } from './domain/session.ts';
export type { PageSnapshot, Signals } from './domain/signals.ts';
export type { FailureReason, Status, UnknownCause } from './domain/status.ts';
export { isStatus, STATUSES, UNKNOWN_CAUSES } from './domain/status.ts';
export type { Applied, Outcome } from './domain/transitions.ts';
export { applyVerdict } from './domain/transitions.ts';
export type { LitStatus } from './domain/unread.ts';
export { LIT_STATUSES, lightsUp, viewTab } from './domain/unread.ts';
export type { Badge } from './ports/badge.ts';
export type { Clock } from './ports/clock.ts';
export type { MessageBus, Unsubscribe } from './ports/message-bus.ts';
export type { Marker, ProviderAdapter, WatchScope } from './ports/provider-adapter.ts';
export type { SessionStore } from './ports/session-store.ts';
export type { TabControl } from './ports/tab-control.ts';
export type { TabPresentation, TabPresenter } from './ports/tab-presenter.ts';
