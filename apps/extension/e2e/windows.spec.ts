import { expect, test } from './fixtures';
import { PAGE_TITLE, serveMockSession, showState, snapshot } from './mock-session';
import {
  badge,
  closeTab,
  discardTab,
  moveTab,
  openSession,
  storedRecord,
  tabInfo,
} from './toolbar';

test.beforeEach(async ({ context }) => serveMockSession(context));

type Tab = Parameters<typeof showState>[0];

/** A turn runs, then ends in `state`. The first status a tab shows never lights (docs/adr/0028). */
async function turnEnds(tab: Tab, state = 'finished'): Promise<void> {
  await showState(tab, snapshot('working'));
  await expect.poll(() => tab.title()).not.toBe(PAGE_TITLE);
  await showState(tab, snapshot(state));
}

/** A finished turn the user hasn't seen: lit Done. */
const finish = (tab: Tab) => turnEnds(tab);

test("each window's badge counts only its own lit tabs", async ({ context, worker }) => {
  const one = await openSession(context, worker, 'a');
  const two = await openSession(context, worker, 'b');
  const three = await openSession(context, worker, 'c', one.windowId);

  await finish(one.tab);
  await turnEnds(three.tab, 'needs-input-question');
  await showState(two.tab, snapshot('working'));

  await expect.poll(() => badge(worker, one.windowId)).toBe('2');
  await expect.poll(() => badge(worker, two.windowId)).toBe('');

  await finish(two.tab);
  await expect.poll(() => badge(worker, two.windowId)).toBe('1');
  await expect.poll(() => badge(worker, one.windowId)).toBe('2');
});

test('a session tab is kept loaded once it reports', async ({ context, worker }) => {
  const one = await openSession(context, worker, 'a');
  await showState(one.tab, snapshot('working'));
  await expect.poll(async () => (await tabInfo(worker, one.tabId)).autoDiscardable).toBe(false);
});

test('moving a tab to the other window moves its count', async ({ context, worker }) => {
  const one = await openSession(context, worker, 'a');
  const two = await openSession(context, worker, 'b');
  await finish(one.tab);
  await expect.poll(() => badge(worker, one.windowId)).toBe('1');

  // Keep the first window open: moving its only tab would close it.
  await openSession(context, worker, 'c', one.windowId);
  await moveTab(worker, one.tabId, two.windowId);
  await expect.poll(() => badge(worker, two.windowId)).toBe('1');
  await expect.poll(() => badge(worker, one.windowId)).toBe('');
});

test('closing a lit tab drops it from the count', async ({ context, worker }) => {
  const one = await openSession(context, worker, 'a');
  const other = await openSession(context, worker, 'b', one.windowId);
  await finish(one.tab);
  await finish(other.tab);
  await expect.poll(() => badge(worker, one.windowId)).toBe('2');

  await closeTab(worker, one.tabId);
  await expect.poll(() => badge(worker, one.windowId)).toBe('1');
});

test('viewing a lit tab lowers the count', async ({ context, worker }) => {
  const one = await openSession(context, worker, 'a');
  await finish(one.tab);
  await expect.poll(() => badge(worker, one.windowId)).toBe('1');

  // Playwright never fires visibilitychange itself; fire the event Chrome sends when the tab is shown.
  await one.tab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(() => badge(worker, one.windowId)).toBe('');
});

test('an unloaded lit tab keeps its count until it is seen', async ({ context, worker }) => {
  const one = await openSession(context, worker, 'a');
  await finish(one.tab);
  await expect.poll(() => badge(worker, one.windowId)).toBe('1');

  // Open another tab in front, so the lit one can be unloaded.
  await openSession(context, worker, 'b', one.windowId);
  const unloaded = await discardTab(worker, one.tabId);
  await expect.poll(async () => (await tabInfo(worker, unloaded)).discarded).toBe(true);
  await expect
    .poll(() => storedRecord(worker, unloaded))
    .toMatchObject({ status: 'unknown', unknownCause: 'unloaded', statusBeforeUnknown: 'done' });
  await expect.poll(() => badge(worker, one.windowId)).toBe('1');
});

test('leaving the sessions for another site drops the tab and lets Chrome unload it again', async ({
  context,
  worker,
}) => {
  await context.route('https://example.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>Elsewhere</title>' }),
  );
  const one = await openSession(context, worker, 'a');
  await finish(one.tab);
  await expect.poll(() => badge(worker, one.windowId)).toBe('1');

  await one.tab.goto('https://example.com/');
  await expect.poll(() => badge(worker, one.windowId)).toBe('');
  await expect.poll(async () => (await tabInfo(worker, one.tabId)).autoDiscardable).toBe(true);
});
