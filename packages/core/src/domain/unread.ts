// The unread policy (product spec, "Status model"; docs/adr/0023): four statuses light up when entered
// and stay lit until the user views the tab. A viewed Done or Stopped rests as Idle.

import type { SessionRecord } from './session.ts';
import type { Status } from './status.ts';

const LIGHTING: ReadonlySet<Status> = new Set<Status>(['needs-input', 'done', 'stopped', 'failed']);

export function lightsUp(status: Status): boolean {
  return LIGHTING.has(status);
}

/** The user viewed the tab. `now` comes from the Clock port. */
export function viewTab(record: SessionRecord, now: number): SessionRecord {
  const status = record.status === 'done' || record.status === 'stopped' ? 'idle' : record.status;
  if (status === record.status && !record.unread) return record;
  return { ...record, status, unread: false, updatedAt: now };
}
