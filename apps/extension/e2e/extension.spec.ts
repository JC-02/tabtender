import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from './fixtures';

test('the extension loads and its background service worker starts', async ({
  context,
  extensionId,
}) => {
  expect(extensionId).toMatch(/^[a-p]{32}$/);
  const [worker] = context.serviceWorkers();
  expect(worker?.url()).toBe(`chrome-extension://${extensionId}/background.js`);
});

test('the in-tab code stays under the 15 KB budget (ADR 0005)', () => {
  const size = (name: string) =>
    statSync(fileURLToPath(new URL(`../.output/chrome-mv3/${name}`, import.meta.url))).size;
  expect(size('page-hook.js') + size('tab-status.js')).toBeLessThan(15 * 1024);
});
