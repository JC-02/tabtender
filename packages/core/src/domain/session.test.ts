import { expect, it } from 'vitest';
import { PLATFORM_BUCKETS } from './session.ts';

it('knows the platform status buckets the session data reports', () => {
  expect(PLATFORM_BUCKETS).toEqual(['working', 'blocked', 'review_ready', 'completed', 'failed']);
});
