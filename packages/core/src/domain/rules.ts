// The status rules (product spec, "Detection rules"; docs/adr/0022): provider-neutral signals and session
// data in, one verdict out, checked in priority order. Idle never comes from here: it is the unread
// policy's view of a Done or Stopped tab (unread.ts).

import type { SessionData } from './session.ts';
import type { Signals } from './signals.ts';
import type { FailureReason, Status, UnknownCause } from './status.ts';

export interface RuleInput {
  /** The browser unloaded the tab, so its last signals are stale. */
  readonly unloaded: boolean;
  readonly page: Signals;
  /** The session data the page loaded; null until it has. */
  readonly session: SessionData | null;
}

/** A rules result. Failed and Unknown always carry their detail, and no other status does. */
export type Verdict =
  | { readonly status: Exclude<Status, 'idle' | 'failed' | 'unknown'> }
  | { readonly status: 'failed'; readonly reason: FailureReason }
  | { readonly status: 'unknown'; readonly cause: UnknownCause };

export type VerdictStatus = Verdict['status'];

const failed = (usageLimit: boolean): Verdict => ({
  status: 'failed',
  reason: usageLimit ? 'usage-limit' : 'platform',
});

export function classify({ unloaded, page, session }: RuleInput): Verdict {
  // Either source naming the usage limit makes it the reason, the more specific one.
  const usageLimit = page.usageLimit || session?.usageLimitReached === true;
  if (unloaded) return { status: 'unknown', cause: 'unloaded' };
  if (page.needsInput || session?.bucket === 'blocked') return { status: 'needs-input' };
  if (page.stopButton && page.working) return { status: 'working' };
  if (page.turnFinished && page.stopRequested) return { status: 'stopped' };
  // Like Stopped, an error fails a turn only once it ends, and outranks a working bucket.
  if (page.turnFinished && page.turnFailed) return failed(usageLimit);
  if (session?.bucket === 'working' && session.workerIdle === true && !page.stopButton) {
    return { status: 'watching' };
  }
  if (session?.usageLimitReached || session?.bucket === 'failed') return failed(usageLimit);
  if (page.turnFinished) return { status: 'done' };
  if (page.starting) return { status: 'starting' };
  return { status: 'unknown', cause: 'unmatched' };
}
