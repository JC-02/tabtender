import type { ProviderAdapter } from '@tabtender/core';
import { MARKER, ORIGIN, PANE_SELECTOR, SESSION_DATA_PATH, SESSION_PAGE_PATH } from './page.ts';
import { readSessionData } from './read-session-data.ts';
import { readSignals } from './read-signals.ts';

/** The path of a claude.ai URL, or null for any other site or a malformed URL. */
function claudePath(url: string): string | null {
  if (!URL.canParse(url, ORIGIN)) return null;
  const parsed = new URL(url, ORIGIN);
  return parsed.origin === ORIGIN ? parsed.pathname : null;
}

const matches = (url: string, path: RegExp) => path.test(claudePath(url) ?? '');

export const claudeCode: ProviderAdapter = {
  id: 'claude-code',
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
