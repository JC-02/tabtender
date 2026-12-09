// A mock Claude Code session page, served by Playwright's own routing so nothing reaches the network.
// The page loads its session data the way claude.ai does (a fetch the page hook taps a copy of), and
// tests swap the primary pane's content to play captured states through.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { BrowserContext, Page } from '@playwright/test';
import type { PageSnapshot } from '@tabtender/core';
import { paneContent, SIDEBAR } from './mock-pane.ts';

const fixtures = new URL('../../../packages/provider-claude-code/fixtures/', import.meta.url);
const fixture = (path: string) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(path, fixtures)), 'utf8'));

/** A captured page state, by file name under fixtures/page. */
export const snapshot = (name: string): PageSnapshot => fixture(`page/${name}.json`).snapshot;

export const SESSION_TITLE = 'Fix the login redirect';
export const PAGE_TITLE = 'Claude Code';
export const PAGE_ICON = '/favicon.ico';

// The captured response with a real-looking title. Its bucket is set to one no rule reads on its own,
// so the page decides the status, as it does once a turn is under way.
const session = {
  ...fixture('session-data/with-repo-watching.json').response,
  title: SESSION_TITLE,
  status_bucket: 'review_ready',
};

const page = `<!doctype html><html><head><title>${PAGE_TITLE}</title>
<link rel="icon" href="${PAGE_ICON}"></head><body>${SIDEBAR}<main data-testid="primary-pane"></main>
<script>fetch('/v1/code/sessions/session_test?include=all');</script></body></html>`;

// The session list: no pane and no session data until the app moves into a session.
const list = `<!doctype html><html><head><title>${PAGE_TITLE}</title>
<link rel="icon" href="${PAGE_ICON}"></head><body>${SIDEBAR}</body></html>`;

/** Moves to another page in the app, without loading one, the way a single-page app does. */
export async function moveInApp(tab: Page, path: string, { session = false } = {}): Promise<void> {
  await tab.evaluate(
    ({ path, session }) => {
      history.pushState(null, '', path);
      document.querySelector('[data-testid="primary-pane"]')?.remove();
      if (!session) return;
      document.body.insertAdjacentHTML('beforeend', '<main data-testid="primary-pane"></main>');
      fetch('/v1/code/sessions/session_test');
    },
    { path, session },
  );
}

/** Serves the mock session at https://claude.ai/code/cshk_test, and the session list at /code. */
export async function serveMockSession(context: BrowserContext): Promise<void> {
  await context.route('https://claude.ai/**', (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/code/cshk_test')
      return route.fulfill({ contentType: 'text/html', body: page });
    if (pathname === '/code') return route.fulfill({ contentType: 'text/html', body: list });
    if (pathname === '/v1/code/sessions/session_test') return route.fulfill({ json: session });
    if (pathname === PAGE_ICON) return route.fulfill({ status: 204 });
    return route.abort();
  });
}

/** Shows a captured state in the pane. */
export async function showState(tab: Page, state: PageSnapshot): Promise<void> {
  await tab.locator('[data-testid="primary-pane"]').evaluate((pane, html) => {
    pane.innerHTML = html;
  }, paneContent(state));
}

/** The tab's favicon: the page's own href, or the status and lit flag drawn into Tabtender's icon. */
export async function favicon(tab: Page): Promise<string> {
  const href = await tab.locator('link[rel~="icon"]').first().getAttribute('href');
  const svg = href?.startsWith('data:image/svg+xml,') ? decodeURIComponent(href.slice(19)) : null;
  if (svg === null) return `page ${href}`;
  const status = svg.match(/data-status="([^"]+)"/)?.[1];
  const lit = svg.match(/data-lit="([^"]+)"/)?.[1] === 'true';
  return `${status}${lit ? ' lit' : ''}`;
}
