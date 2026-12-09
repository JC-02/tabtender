import { describe, expect, it } from 'vitest';
import { HOOK_SOURCE, sessionDataFrom, sessionDataMessage } from './messages.ts';

const ORIGIN = 'https://claude.ai';
const self = {};

const event = (data: unknown, source: unknown = self, origin = ORIGIN) =>
  ({ data, source, origin }) as unknown as MessageEvent;

describe('the page hook message', () => {
  it('carries the session data under the hook source', () => {
    expect(sessionDataMessage({ id: 1 })).toEqual({ source: HOOK_SOURCE, body: { id: 1 } });
  });

  it('is read back from this window and origin', () => {
    expect(sessionDataFrom(event(sessionDataMessage({ id: 1 })), self, ORIGIN)).toEqual({ id: 1 });
  });

  it.each([
    ['another window', event(sessionDataMessage({ id: 1 }), {})],
    ['another origin', event(sessionDataMessage({ id: 1 }), self, 'https://example.com')],
    ['another source', event({ source: 'other', body: {} })],
    ['plain text', event('hello')],
    ['null', event(null)],
    ['a message without a body', event({ source: HOOK_SOURCE })],
  ])('is ignored from %s', (_name, received) => {
    expect(sessionDataFrom(received, self, ORIGIN)).toBeUndefined();
  });
});
