import type { ProviderAdapter } from '@tabtender/core';
import { MARKER, ORIGIN, PANE_SELECTOR, SESSION_DATA_PATH, SESSION_PAGE_PATH } from './page.ts';
import { readSessionData } from './read-session-data.ts';
import { readSignals } from './read-signals.ts';

/** A claude.ai URL whose path matches the pattern; false for another site or a malformed URL. */
function matches(url: string, pattern: RegExp): boolean {
  if (!URL.canParse(url, ORIGIN)) return false;
  const parsed = new URL(url, ORIGIN);
  return parsed.origin === ORIGIN && pattern.test(parsed.pathname);
}

export const claudeCode: ProviderAdapter = {
  id: 'claude-code',
  // The extension applies this through a CSS variable (AGENTS.md, "Design rules").
  accentColor: '#D97757',
  scope: {
    matches: `${ORIGIN}/code/*`,
    paneSelector: PANE_SELECTOR,
    markers: [MARKER.stopButton, MARKER.turnOpen, MARKER.announcer, MARKER.bootChecklist],
  },
  // Pages are only ever absolute URLs; a relative one is not a session page.
  isSessionPage: (url) => URL.canParse(url) && matches(url, SESSION_PAGE_PATH),
  // The page's own requests may be relative to claude.ai.
  isSessionDataRequest: (url) => matches(url, SESSION_DATA_PATH),
  readSignals,
  readSessionData,
};
