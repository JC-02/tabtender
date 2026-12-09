import { describe, expect, it } from 'vitest';
import { HOOK_SOURCE, sessionDataFrom, sessionDataMessage } from './messages.ts';

const ORIGIN = 'https://claude.ai';
const self = {};

const event = (data: unknown, source: unknown = self, origin = ORIGIN) =>
  ({ data, source, origin }) as unknown as MessageEvent;

describe('the page hook message', () => {
  it('carries the session data and its request URL under the hook source', () => {
    expect(sessionDataMessage({ id: 1 }, '/v1/s')).toEqual({
      source: HOOK_SOURCE,
      url: '/v1/s',
      body: { id: 1 },
    });
  });

  it('is read back from this window and origin', () => {
    expect(sessionDataFrom(event(sessionDataMessage({ id: 1 }, '/v1/s')), self, ORIGIN)).toEqual({
      url: '/v1/s',
      body: { id: 1 },
    });
  });

  it.each([
    ['another window', event(sessionDataMessage({ id: 1 }, '/v1/s'), {})],
    ['another origin', event(sessionDataMessage({ id: 1 }, '/v1/s'), self, 'https://example.com')],
    ['another source', event({ source: 'other', body: {} })],
    ['plain text', event('hello')],
    ['null', event(null)],
    ['a message without a body', event({ source: HOOK_SOURCE, url: '/v1/s' })],
    ['a message without a URL', event({ source: HOOK_SOURCE, body: {} })],
  ])('is ignored from %s', (_name, received) => {
    expect(sessionDataFrom(received, self, ORIGIN)).toBeUndefined();
  });
});
