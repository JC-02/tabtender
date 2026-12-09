import type { ProviderAdapter } from '@tabtender/core';
import { MARKER, MARKER_SELECTOR, PANE_SELECTOR, SCOPE_MATCHES } from './page.ts';
import { readSessionData } from './read-session-data.ts';
import { readSignals } from './read-signals.ts';
import { isSessionDataFor, isSessionDataRequest, isSessionPage } from './urls.ts';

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
  isSessionPage,
  isSessionDataRequest,
  isSessionDataFor,
  readSignals,
  readSessionData,
};
