import type { ProviderAdapter } from '@tabtender/core';
import { MARKER, markerSelectors, paneSelector, SCOPE_MATCHES } from './page.ts';
import { readSessionData } from './read-session-data.ts';
import { readSignals } from './read-signals.ts';
import { isSessionDataFor, isSessionDataRequest, isSessionPage } from './urls.ts';

const selector = markerSelectors();

export const claudeCode: ProviderAdapter = {
  id: 'claude-code',
  // The extension applies this through a CSS variable (AGENTS.md, "Design rules").
  accentColor: '#D97757',
  scope: {
    matches: SCOPE_MATCHES,
    paneSelector: paneSelector(),
    markers: Object.values(MARKER).map((name) => ({ name, selector: selector[name] })),
    stopSelector: selector[MARKER.stopButton],
  },
  isSessionPage,
  isSessionDataRequest,
  isSessionDataFor,
  readSignals,
  readSessionData,
};
