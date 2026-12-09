import type { FailureReason, Status, UnknownCause } from './status.ts';

/** Identifies a provider adapter, e.g. 'claude-code'. Open-ended: providers are added, not edited in. */
export type ProviderId = string;

/** The platform's own status, as its session data reports it. */
export const PLATFORM_BUCKETS = [
  'working',
  'blocked',
  'review_ready',
  'completed',
  'failed',
] as const;

export type PlatformBucket = (typeof PLATFORM_BUCKETS)[number];

export function isPlatformBucket(value: unknown): value is PlatformBucket {
  return (PLATFORM_BUCKETS as readonly unknown[]).includes(value);
}

/** What a provider adapter reads from the session data the page has already loaded. */
export interface SessionData {
  readonly sessionId: string;
  readonly title: string;
  readonly repo: string | null;
  readonly branch: string | null;
  readonly environmentId: string | null;
  readonly bucket: PlatformBucket | null;
  /** The worker is idle; null when the data doesn't say. */
  readonly workerIdle: boolean | null;
  /** The account's usage limit is reached. Adapters leave this false until a capture shows it. */
  readonly usageLimitReached: boolean;
  readonly unread: boolean;
  readonly statusLine: string | null;
}

/** The common record every adapter produces, one per open session tab (Architecture, "Provider adapter"). */
export interface SessionRecord {
  readonly tabId: number;
  readonly windowId: number;
  readonly provider: ProviderId;
  readonly sessionId: string | null;
  readonly title: string;
  readonly repo: string | null;
  readonly branch: string | null;
  readonly environment: string | null;
  readonly status: Status;
  readonly unknownCause: UnknownCause | null;
  readonly failureReason: FailureReason | null;
  /** While Unknown: the status before it, so a brief Unknown doesn't relight a tab the user has seen. */
  readonly statusBeforeUnknown: Status | null;
  readonly unread: boolean;
  readonly statusLine: string | null;
  /** Milliseconds since the epoch, from the Clock port. */
  readonly updatedAt: number;
}
