// Builds a mock session pane from a fixture's PageSnapshot, as markup the extension reads the way it reads
// claude.ai: test ids for markers (the turn mark as a class name), live regions and status labels. Used by
// the unit tests and the browser test's mock session page, so both read the captured states.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PageSnapshot } from '@tabtender/core';

// From this file's directory: under happy-dom, import.meta.url is not a file URL.
const FIXTURES = join(import.meta.dirname, '../../../packages/provider-claude-code/fixtures');

/** A captured fixture file, by path under the provider's fixtures/. */
export const fixture = (path: string) => JSON.parse(readFileSync(join(FIXTURES, path), 'utf8'));

/** A captured page state, by file name under fixtures/page. */
export const snapshot = (name: string): PageSnapshot => fixture(`page/${name}.json`).snapshot;

const SVG = 'data:image/svg+xml,';

/** What an icon href shows: the status and light drawn into our SVG, or the page's own href. */
export function iconLabel(href: string | null): string {
  if (href === null || !href.startsWith(SVG)) return `page ${href}`;
  const svg = decodeURIComponent(href.slice(SVG.length));
  const status = svg.match(/data-status="([^"]+)"/)?.[1];
  const lit = svg.match(/data-lit="([^"]+)"/)?.[1] === 'true';
  return `${status}${lit ? ' lit' : ''}`;
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function marker(name: string): string {
  if (name === 'TurnStatusClayMark') return '<span class="TurnStatusClayMark_a1b2"></span>';
  if (name === 'code-prompt-stop') return '<div data-testid="code-prompt-stop" tabindex="0"></div>';
  if (name === 'response-status-announcer') {
    return '<div data-testid="response-status-announcer" aria-live="polite"></div>';
  }
  return `<div data-testid="${name}"></div>`;
}

/** The inside of the primary pane for a captured snapshot. */
export function paneContent(snapshot: PageSnapshot): string {
  return [
    ...snapshot.markers.map(marker),
    ...snapshot.liveRegionTexts.map((text) => `<p aria-live="polite">${escapeHtml(text)}</p>`),
    ...snapshot.labels.map((label) => `<span role="status">${escapeHtml(label)}</span>`),
  ].join('');
}

/** A sidebar row for another session: never read, since it sits outside the pane. */
export const SIDEBAR =
  '<nav><span role="status">Awaiting input</span><p aria-live="polite">Needs your input</p>' +
  '<div data-testid="code-prompt-stop"></div></nav>';
