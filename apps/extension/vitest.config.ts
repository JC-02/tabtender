import { defineProject } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

// WxtVitest swaps the browser APIs for WXT's in-memory fakeBrowser, so Chrome adapters are unit-tested.
export default defineProject({
  plugins: [WxtVitest()],
  test: { name: 'extension', include: ['src/**/*.test.ts'] },
});
