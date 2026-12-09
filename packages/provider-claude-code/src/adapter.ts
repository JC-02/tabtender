import type { ProviderAdapter } from '@tabtender/core';
import {
  MARKER,
  MARKER_SELECTOR,
  ORIGIN,
  PANE_SELECTOR,
  SCOPE_MATCHES,
  SESSION_DATA_PATH,
  SESSION_PAGE_PATH,
} from './page.ts';
import { readSessionData } from './read-session-data.ts';
import { readSignals } from './read-signals.ts';

/** A claude.ai URL whose path matches the pattern; false for another site or an unparsable URL. */
function matches(url: URL | null, pattern: RegExp): boolean {
  return url?.origin === ORIGIN && pattern.test(url.pathname);
}

export const claudeCode: ProviderAdapter = {
  id: 'claude-code',
  // The extension applies this through a CSS variable (AGENTS.md, "Design rules").
  accentColor: '#D97757',
  scope: {
    matches: SCOPE_MATCHES,
    paneSelector: PANE_SELECTOR,
    markers: Object.values(MARKER).map((name) => ({ name, selector: MARKER_SELECTOR[name] })),
    stopSelector: MARKER_SELECTOR[MARKER.stopButton],
  },
  // Pages are only ever absolute URLs, so a relative one is not a session page; the page's own
  // requests may be relative to claude.ai.
  isSessionPage: (url) => matches(URL.parse(url), SESSION_PAGE_PATH),
  isSessionDataRequest: (url) => matches(URL.parse(url, ORIGIN), SESSION_DATA_PATH),
  readSignals,
  readSessionData,
};
