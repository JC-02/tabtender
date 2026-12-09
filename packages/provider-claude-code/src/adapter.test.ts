import { describe, expect, it } from 'vitest';
import { claudeCode } from './adapter.ts';
import { readSessionData } from './read-session-data.ts';
import { readSignals } from './read-signals.ts';

describe('claudeCode adapter', () => {
  it('names itself and its accent', () => {
    expect(claudeCode.id).toBe('claude-code');
    expect(claudeCode.accentColor).toBe('#D97757');
  });

  it('watches only the session pane, for the five markers the rules read and the Stop control', () => {
    expect(claudeCode.scope).toEqual({
      matches: 'https://claude.ai/code*',
      paneSelector: '[data-testid="primary-pane"]',
      markers: [
        { name: 'code-prompt-stop', selector: '[data-testid="code-prompt-stop"]' },
        {
          name: 'TurnStatusClayMark',
          selector: '[data-testid="TurnStatusClayMark"], [class*="TurnStatusClayMark"]',
        },
        {
          name: 'response-status-announcer',
          selector: '[data-testid="response-status-announcer"]',
        },
        { name: 'init-checklist', selector: '[data-testid="init-checklist"]' },
        { name: 'usage-limit-card-gauge', selector: '[data-testid="usage-limit-card-gauge"]' },
      ],
      stopSelector: '[data-testid="code-prompt-stop"]',
    });
  });

  it('reads with the package readers', () => {
    expect(claudeCode.readSignals).toBe(readSignals);
    expect(claudeCode.readSessionData).toBe(readSessionData);
  });

  it.each<readonly [string, boolean]>([
    ['https://claude.ai/code/cshk_abc', true],
    ['https://claude.ai/code/cshk_abc?tab=1#end', true],
    // Seen on a live session page, 2026-12-09.
    ['https://claude.ai/code/session_01UtRi2KBJkn2eL96486Tnvc', true],
    ['https://claude.ai/code/session_01Ut/settings', false],
    ['https://claude.ai/code', false],
    ['https://claude.ai/code/', false],
    ['https://claude.ai/code/new', false],
    ['https://claude.ai/code/settings', false],
    ['https://claude.ai/code/cshk_abc/settings', false],
    ['https://claude.ai/chat/abc', false],
    ['https://claude.ai/old/code/cshk_abc', false],
    ['http://claude.ai/code/cshk_abc', false],
    ['https://example.com/code/cshk_abc', false],
    ['not a url', false],
    ['/code/cshk_abc', false],
  ])('isSessionPage(%s) is %s', (url, expected) => {
    expect(claudeCode.isSessionPage(url)).toBe(expected);
  });

  it.each<readonly [string, boolean]>([
    ['https://claude.ai/v1/code/sessions/session_1', true],
    ['https://claude.ai/v1/code/sessions/session_1?omit_bound_device=true', true],
    ['/v1/code/sessions/session_1', true],
    ['/v1/code/sessions/session_1/events', false],
    ['/v1/code/sessions', false],
    ['/v1/code/sessions/', false],
    ['/api/v1/code/sessions/session_1', false],
    ['https://example.com/v1/code/sessions/session_1', false],
    ['https://[bad-host/v1/code/sessions/session_1', false],
  ])('isSessionDataRequest(%s) is %s', (url, expected) => {
    expect(claudeCode.isSessionDataRequest(url)).toBe(expected);
  });

  it.each<readonly [string, string, boolean]>([
    // The live page and its request share the session_ id (seen 2026-12-09).
    ['/v1/code/sessions/session_a?x=1', 'https://claude.ai/code/session_a', true],
    ['https://claude.ai/v1/code/sessions/session_a', 'https://claude.ai/code/session_a', true],
    ['/v1/code/sessions/session_b', 'https://claude.ai/code/session_a', false],
    // A cshk_ page names no session_ id, so its data can't be told apart (spike captures).
    ['/v1/code/sessions/session_b', 'https://claude.ai/code/cshk_a', true],
  ])('isSessionDataFor(%s, %s) is %s', (request, page, expected) => {
    expect(claudeCode.isSessionDataFor(request, page)).toBe(expected);
  });
});
