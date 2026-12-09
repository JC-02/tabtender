import { describe, expect, it } from 'vitest';
import { isStatus, STATUSES, UNKNOWN_CAUSES } from './status.ts';

describe('statuses', () => {
  it('lists the nine statuses of the status model', () => {
    expect(STATUSES).toEqual([
      'starting',
      'working',
      'watching',
      'needs-input',
      'done',
      'idle',
      'stopped',
      'failed',
      'unknown',
    ]);
  });

  it('splits Unknown by cause', () => {
    expect(UNKNOWN_CAUSES).toEqual(['unloaded', 'unmatched']);
  });

  it.each(STATUSES)('recognises %s', (status) => {
    expect(isStatus(status)).toBe(true);
  });

  it.each(['Working', 'needs_input', '', null, 3])('rejects %j', (value) => {
    expect(isStatus(value)).toBe(false);
  });
});
