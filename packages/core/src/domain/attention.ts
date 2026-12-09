// What a window's badge shows (docs/adr/0030): how many tabs need the user, and the most urgent status.

import type { SessionRecord } from './session.ts';
import type { Status } from './status.ts';
import { lightsUp } from './unread.ts';

/** The lit statuses, most urgent first: blocked on you, then broken, interrupted, finished. */
export const ATTENTION_ORDER = [
  'needs-input',
  'failed',
  'stopped',
  'done',
] as const satisfies readonly Status[];

export type AttentionStatus = (typeof ATTENTION_ORDER)[number];

export interface Attention {
  readonly count: number;
  /** The most urgent lit status, or null when nothing is lit. */
  readonly status: AttentionStatus | null;
}

/** The status a record counts as: a discarded tab counts as what it showed before it went Unknown. */
export function shownStatus(record: SessionRecord): Status | null {
  return record.status === 'unknown' ? record.statusBeforeUnknown : record.status;
}

export function isLit(record: SessionRecord): boolean {
  const status = shownStatus(record);
  return record.unread && status !== null && lightsUp(status);
}

export function attentionOf(records: readonly SessionRecord[]): Attention {
  const lit = records.filter(isLit).map(shownStatus);
  const status = ATTENTION_ORDER.find((candidate) => lit.includes(candidate)) ?? null;
  return { count: lit.length, status };
}
