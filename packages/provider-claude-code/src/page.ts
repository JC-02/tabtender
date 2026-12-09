// Everything this package knows about claude.ai/code pages, in one place (AGENTS.md, "Adapter rules").
// Strings are the English interface's, as captured in the spike (fixtures/page).

export const MARKER = {
  stopButton: 'code-prompt-stop',
  turnOpen: 'TurnStatusClayMark',
  announcer: 'response-status-announcer',
  bootChecklist: 'init-checklist',
  usageLimitCard: 'usage-limit-card-gauge',
} as const;

type MarkerName = (typeof MARKER)[keyof typeof MARKER];
const testId = (id: string) => `[data-testid="${id}"]`;

// How each marker sits in the DOM. The spike recorded names only: the turn mark looks like a component
// name rather than a test id, so its selector is unconfirmed until devtools/page-snapshot.js shows which
// part matches on the real page. Built by a pure call, so a bundle that needs no selectors (the page
// hook) drops them all.
const markerSelectors = (): Readonly<Record<MarkerName, string>> => ({
  [MARKER.stopButton]: testId(MARKER.stopButton),
  [MARKER.turnOpen]: `${testId(MARKER.turnOpen)}, [class*="${MARKER.turnOpen}"]`,
  [MARKER.announcer]: testId(MARKER.announcer),
  [MARKER.bootChecklist]: testId(MARKER.bootChecklist),
  [MARKER.usageLimitCard]: testId(MARKER.usageLimitCard),
});
export const MARKER_SELECTOR = /* @__PURE__ */ markerSelectors();

// The session data's worker_status when the worker is idle.
export const WORKER_IDLE = 'idle';

/** The live site's session response holds the session under this key (wrapped-response.json). */
export const SESSION_WRAPPER = 'response_shape';

export const TEXT = {
  needsInput: 'Needs your input',
  askingPrefix: 'Claude is asking: ',
  proposingPlan: 'Proposing plan',
  working: 'Working',
  finished: 'Claude finished the response',
  stoppedSuffix: ' Stopped',
  // A curly apostrophe, as the page writes it ("Usage limit reached" capture).
  turnError: 'Claude’s response stopped with an error',
} as const;

export const ORIGIN = 'https://claude.ai';
// The pages the extension watches; isSessionPage narrows them to session pages.
// The session list too: the app moves into a session without loading a page, so the scripts must already
// be there.
export const SCOPE_MATCHES = `${ORIGIN}/code*`;
// Session pages use a cshk_ id (spike captures) or a session_ id (seen live, 2026-12-09); other pages
// under /code are not sessions.
export const SESSION_ID_PREFIX = 'session_';
export const SESSION_PAGE_PATH = /^\/code\/(cshk|session)_[^/]+$/;
export const SESSION_DATA_PATH = /^\/v1\/code\/sessions\/[^/]+$/;

// Unconfirmed: the spike named the pane 'primary-pane' but didn't record its attribute; step 3's
// real-page check confirms this selector.
export const PANE_SELECTOR = /* @__PURE__ */ testId('primary-pane');
