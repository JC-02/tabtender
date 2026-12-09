import { describe, expect, it } from 'vitest';
import {
  HOOK_SOURCE,
  sessionDataFrom,
  sessionDataMessage,
  TAB_MESSAGE_VERSION,
  tabMessage,
  tabMessageFrom,
} from './messages.ts';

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

describe('the tab message', () => {
  const presentation = { title: 'Fix the login redirect', status: 'done', lit: true } as const;

  it('carries the tab presentation under a version, or null when the tab left its session', () => {
    expect(tabMessage(presentation)).toEqual({ v: TAB_MESSAGE_VERSION, tab: presentation });
    expect(tabMessage(null)).toEqual({ v: TAB_MESSAGE_VERSION, tab: null });
    expect(TAB_MESSAGE_VERSION).toBe(1);
  });

  it('is read back as the presentation, or null for a tab that left', () => {
    expect(tabMessageFrom(tabMessage(presentation))).toEqual({ tab: presentation });
    expect(tabMessageFrom(tabMessage(null))).toEqual({ tab: null });
  });

  it.each([
    ['another version', { v: 2, tab: presentation }],
    ['no version', { tab: presentation }],
    ['no tab', { v: 1 }],
    ['plain text', 'hello'],
    ['null', null],
    ['a tab that is not an object', { v: 1, tab: 'done' }],
    ['an unknown status', { v: 1, tab: { ...presentation, status: 'busy' } }],
    ['a title that is not text', { v: 1, tab: { ...presentation, title: 3 } }],
    ['a light that is not a boolean', { v: 1, tab: { ...presentation, lit: 'yes' } }],
  ])('is ignored with %s', (_name, value) => {
    expect(tabMessageFrom(value)).toBeUndefined();
  });
});
