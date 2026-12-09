// Loads the built extension (.output/chrome-mv3) into Chromium for each test.

import { fileURLToPath } from 'node:url';
import { type BrowserContext, test as base, chromium, type Worker } from '@playwright/test';

export const extensionPath = fileURLToPath(new URL('../.output/chrome-mv3', import.meta.url));

export const test = base.extend<{ context: BrowserContext; worker: Worker; extensionId: string }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright fixtures take their dependencies as a destructured object.
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      // Optional override for machines whose preinstalled Chromium doesn't match this Playwright version.
      executablePath: process.env.TABTENDER_CHROMIUM || undefined,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });
    await use(context);
    await context.close();
  },
  /** The extension's background service worker, where tests can call Chrome's extension APIs. */
  worker: async ({ context }, use) => {
    await use(context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker')));
  },
  extensionId: async ({ worker }, use) => {
    await use(new URL(worker.url()).host);
  },
});

export const { expect } = test;
