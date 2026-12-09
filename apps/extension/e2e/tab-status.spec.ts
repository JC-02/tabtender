import { expect, test } from './fixtures';
import {
  BOOT_ONLY,
  favicon,
  HEAD,
  moveInApp,
  PAGE_ICON,
  PAGE_TITLE,
  SESSION_PATH,
  SESSION_TITLE,
  SESSION_URL,
  serveMockSession,
  showState,
  snapshot,
} from './mock-session';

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

test('a turn stopped by the usage limit shows as failed, and stays failed once the error clears', async ({
  context,
}) => {
  const tab = await context.newPage();
  await tab.goto(SESSION_URL);

  await showState(tab, snapshot('working'));
  await expect.poll(() => favicon(tab)).toBe('working');

  const limited = snapshot('usage-limit');
  await showState(tab, limited);
  await expect.poll(() => favicon(tab)).toBe('failed lit');
  await expect(tab).toHaveTitle(SESSION_TITLE);

  // The error announcement clears after a while, as the finished one does.
  await showState(tab, {
    ...limited,
    liveRegionTexts: limited.liveRegionTexts.filter((text) => !text.includes('error')),
  });
  await tab.waitForTimeout(100);
  expect(await favicon(tab)).toBe('failed lit');
});

test('a page in no known state keeps its own favicon', async ({ context }) => {
  const tab = await context.newPage();
  await tab.goto(SESSION_URL);

  await showState(tab, BOOT_ONLY);
  await expect(tab).toHaveTitle(SESSION_TITLE);
  expect(await favicon(tab)).toBe(`page ${PAGE_ICON}`);

  // And it gets its icon back after a known state.
  await showState(tab, snapshot('working'));
  await expect.poll(() => favicon(tab)).toBe('working');
  await showState(tab, BOOT_ONLY);
  await expect.poll(() => favicon(tab)).toBe(`page ${PAGE_ICON}`);
});

test('a page outside the sessions is left alone', async ({ context }) => {
  await context.route('https://claude.ai/code/settings', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: HEAD,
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

  await moveInApp(tab, SESSION_PATH, { session: true });
  await showState(tab, snapshot('working'));
  await expect(tab).toHaveTitle(SESSION_TITLE);
  await expect.poll(() => favicon(tab)).toBe('working');

  await moveInApp(tab, '/code');
  await expect(tab).toHaveTitle(PAGE_TITLE);
  expect(await favicon(tab)).toBe(`page ${PAGE_ICON}`);
});
