import { expect, test } from './fixtures';
import {
  favicon,
  moveInApp,
  PAGE_ICON,
  PAGE_TITLE,
  SESSION_TITLE,
  serveMockSession,
  showState,
  snapshot,
} from './mock-session';

const SESSION_URL = 'https://claude.ai/code/cshk_test';

test.beforeEach(async ({ context }) => serveMockSession(context));

test('working, then needs input, then done; viewing the tab rests it as idle', async ({
  context,
}) => {
  const tab = await context.newPage();
  await tab.goto(SESSION_URL);

  await showState(tab, snapshot('working'));
  await expect(tab).toHaveTitle(SESSION_TITLE);
  await expect.poll(() => favicon(tab)).toBe('working');

  await showState(tab, snapshot('needs-input-question'));
  await expect.poll(() => favicon(tab)).toBe('needs-input lit');

  await showState(tab, snapshot('working'));
  await expect.poll(() => favicon(tab)).toBe('working');

  await showState(tab, snapshot('finished'));
  await expect.poll(() => favicon(tab)).toBe('done lit');
  await expect(tab).toHaveTitle(SESSION_TITLE);

  // Returning to the tab: Playwright keeps every tab visible and never fires visibilitychange itself
  // (plain Chromium does), so the test fires the event Chrome sends when the tab is shown again.
  await tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(() => favicon(tab)).toBe('idle');
  await expect(tab).toHaveTitle(SESSION_TITLE);
});

test('working, then Stop clicked: the finished turn shows as stopped', async ({ context }) => {
  const tab = await context.newPage();
  await tab.goto(SESSION_URL);

  await showState(tab, snapshot('working'));
  await expect.poll(() => favicon(tab)).toBe('working');

  await tab.locator('main [data-testid="code-prompt-stop"]').dispatchEvent('click');
  await showState(tab, snapshot('stopped-by-user'));
  await expect.poll(() => favicon(tab)).toBe('stopped lit');
  await expect(tab).toHaveTitle(SESSION_TITLE);
});

test('a page in no known state keeps its own favicon', async ({ context }) => {
  const tab = await context.newPage();
  await tab.goto(SESSION_URL);

  // The boot checklist alone matches no captured state, so the status is Unknown.
  await showState(tab, {
    markers: ['init-checklist'],
    liveRegionTexts: [],
    labels: [],
    stopClicked: false,
  });
  await expect(tab).toHaveTitle(SESSION_TITLE);
  expect(await favicon(tab)).toBe(`page ${PAGE_ICON}`);

  // And it gets its icon back after a known state.
  await showState(tab, snapshot('working'));
  await expect.poll(() => favicon(tab)).toBe('working');
  await showState(tab, {
    markers: ['init-checklist'],
    liveRegionTexts: [],
    labels: [],
    stopClicked: false,
  });
  await expect.poll(() => favicon(tab)).toBe(`page ${PAGE_ICON}`);
});

test('a page outside the sessions is left alone', async ({ context }) => {
  await context.route('https://claude.ai/code/settings', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<title>${PAGE_TITLE}</title><link rel="icon" href="${PAGE_ICON}">`,
    }),
  );
  const tab = await context.newPage();
  await tab.goto('https://claude.ai/code/settings');
  await expect(tab).toHaveTitle(PAGE_TITLE);
  expect(await favicon(tab)).toBe(`page ${PAGE_ICON}`);
});

test('a session opened from the session list, and left for it, without a page load', async ({
  context,
}) => {
  const tab = await context.newPage();
  await tab.goto('https://claude.ai/code');

  await moveInApp(tab, '/code/cshk_test', { session: true });
  await showState(tab, snapshot('working'));
  await expect(tab).toHaveTitle(SESSION_TITLE);
  await expect.poll(() => favicon(tab)).toBe('working');

  await moveInApp(tab, '/code');
  await expect(tab).toHaveTitle(PAGE_TITLE);
  expect(await favicon(tab)).toBe(`page ${PAGE_ICON}`);
});
