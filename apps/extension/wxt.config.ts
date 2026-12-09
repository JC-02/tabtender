import { claudeCode } from '@tabtender/provider-claude-code';
import { defineConfig } from 'wxt';

// The in-tab scripts are unlisted scripts declared here rather than WXT content scripts: WXT's
// content-script runtime alone would take a fifth of the 15 KB in-tab budget (ADR 0005, ADR 0028).
const inTab = { matches: [claudeCode.scope.matches], run_at: 'document_start' as const };

export default defineConfig({
  srcDir: 'src',
  manifest: {
    name: 'Tabtender',
    description: "Shows each coding agent session's title and live status in its browser tab.",
    content_scripts: [
      // In the page's own world, before its scripts run, so it can tap a copy of its session data.
      { ...inTab, js: ['page-hook.js'], world: 'MAIN' },
      { ...inTab, js: ['tab-status.js'] },
    ],
  },
});
