// What a window's badge shows (docs/adr/0030): how many tabs need the user, and the most urgent status.

import type { SessionRecord } from './session.ts';
import { LIT_STATUSES, type LitStatus } from './unread.ts';

export interface Attention {
  readonly count: number;
  /** The most urgent lit status, or null when nothing is lit. */
  readonly status: LitStatus | null;
}

/**
 * The lit status a record counts as on the badge, or null when it isn't lit. A discarded tab counts as
 * what it showed before it went Unknown.
 */
export function litStatus(record: SessionRecord): LitStatus | null {
  if (!record.unread) return null;
  const shown = record.status === 'unknown' ? record.statusBeforeUnknown : record.status;
  return LIT_STATUSES.find((status) => status === shown) ?? null;
}

export function attentionOf(records: readonly SessionRecord[]): Attention {
  const lit = records.map(litStatus).filter((status) => status !== null);
  const status = LIT_STATUSES.find((candidate) => lit.includes(candidate)) ?? null;
  return { count: lit.length, status };
}
