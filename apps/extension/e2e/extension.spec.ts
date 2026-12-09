import { expect, test } from './fixtures';

test('the extension loads and its background service worker starts', async ({
  context,
  extensionId,
}) => {
  expect(extensionId).toMatch(/^[a-p]{32}$/);
  const [worker] = context.serviceWorkers();
  expect(worker?.url()).toBe(`chrome-extension://${extensionId}/background.js`);
});
