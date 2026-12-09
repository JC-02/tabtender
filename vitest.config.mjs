import { defineConfig } from 'vitest/config';

// One run covers the whole workspace: a project per package, one coverage gate at 100%.
export default defineConfig({
  test: {
    passWithNoTests: true,
    projects: [
      { test: { name: 'scripts', include: ['scripts/**/*.test.mjs'] } },
      { test: { name: 'core', include: ['packages/core/src/**/*.test.ts'] } },
      {
        test: {
          name: 'provider-claude-code',
          include: ['packages/provider-claude-code/src/**/*.test.ts'],
        },
      },
      { test: { name: 'extension', include: ['apps/extension/src/**/*.test.ts'] } },
    ],
    coverage: {
      provider: 'v8',
      include: ['scripts/**/*.mjs', 'packages/*/src/**/*.ts', 'apps/extension/src/**/*.ts'],
      // Entry points stay humble and are covered by the browser tests (AGENTS.md, "Coverage policy").
      exclude: ['**/*.test.*', 'apps/extension/src/entrypoints/**'],
      reporter: ['text', 'lcov'],
      thresholds: { lines: 100, branches: 100, functions: 100, statements: 100 },
    },
  },
});
