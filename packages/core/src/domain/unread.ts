// The unread policy (product spec, "Status model"; docs/adr/0023): four statuses light up when entered
// and stay lit until the user views the tab. A viewed Done or Stopped rests as Idle.

import type { SessionRecord } from './session.ts';
import type { Status } from './status.ts';

/** The statuses that light up, most urgent first: the toolbar badge's order (docs/adr/0030). */
export const LIT_STATUSES = [
  'needs-input',
  'failed',
  'stopped',
  'done',
] as const satisfies readonly Status[];

export type LitStatus = (typeof LIT_STATUSES)[number];

const LIGHTING: ReadonlySet<Status> = new Set<Status>(LIT_STATUSES);

export function lightsUp(status: Status): boolean {
  return LIGHTING.has(status);
}

/** What a status rests as once viewed: Done and Stopped become Idle. */
function rest(status: Status): Status {
  return status === 'done' || status === 'stopped' ? 'idle' : status;
}

/** The user viewed the tab. `now` comes from the Clock port. A briefly Unknown tab rests too. */
export function viewTab(record: SessionRecord, now: number): SessionRecord {
  const status = rest(record.status);
  const statusBeforeUnknown = record.statusBeforeUnknown && rest(record.statusBeforeUnknown);
  if (
    status === record.status &&
    statusBeforeUnknown === record.statusBeforeUnknown &&
    !record.unread
  ) {
    return record;
  }
  return { ...record, status, statusBeforeUnknown, unread: false, updatedAt: now };
}
