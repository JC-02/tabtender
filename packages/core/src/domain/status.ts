// The status model (product spec, "Status model"): nine statuses plus a separate unread flag.

export const STATUSES = [
  'starting',
  'working',
  'watching',
  'needs-input',
  'done',
  'idle',
  'stopped',
  'failed',
  'unknown',
] as const;

export type Status = (typeof STATUSES)[number];

export function isStatus(value: unknown): value is Status {
  return (STATUSES as readonly unknown[]).includes(value);
}

// Unknown is split by cause: an unloaded tab (asleep in the side panel) or signals that match no rule.
export const UNKNOWN_CAUSES = ['unloaded', 'unmatched'] as const;

export type UnknownCause = (typeof UNKNOWN_CAUSES)[number];

// Failed carries its reason, shown in the panel and tooltip: a platform failure or a reached usage limit.
export type FailureReason = 'platform' | 'usage-limit';
