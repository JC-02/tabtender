import { expect, it } from 'vitest';
import { isPlatformBucket, PLATFORM_BUCKETS } from './session.ts';

it('knows the platform status buckets the session data reports', () => {
  expect(PLATFORM_BUCKETS).toEqual(['working', 'blocked', 'review_ready', 'completed', 'failed']);
});

it.each(PLATFORM_BUCKETS)('recognises the bucket %s', (bucket) => {
  expect(isPlatformBucket(bucket)).toBe(true);
});

it.each(['Working', 'review-ready', '', null, 3])('rejects %j as a bucket', (value) => {
  expect(isPlatformBucket(value)).toBe(false);
});
