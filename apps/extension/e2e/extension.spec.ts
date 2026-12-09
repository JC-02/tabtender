import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, extensionPath, test } from './fixtures';

test('the extension loads and its background service worker starts', async ({
  context,
  extensionId,
}) => {
  expect(extensionId).toMatch(/^[a-p]{32}$/);
  const [worker] = context.serviceWorkers();
  expect(worker?.url()).toBe(`chrome-extension://${extensionId}/background.js`);
});

test('the in-tab code stays under the 15 KB budget (ADR 0005)', () => {
  const manifest = JSON.parse(readFileSync(join(extensionPath, 'manifest.json'), 'utf8'));
  const inTab: string[] = manifest.content_scripts.flatMap((script: { js: string[] }) => script.js);
  expect(inTab).toEqual(['page-hook.js', 'tab-status.js']);
  const total = inTab.reduce((sum, name) => sum + statSync(join(extensionPath, name)).size, 0);
  expect(total).toBeLessThan(15 * 1024);
});
