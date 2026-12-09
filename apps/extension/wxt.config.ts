import { claudeCode } from '@tabtender/provider-claude-code';
import { defineConfig } from 'wxt';

// The in-tab scripts are unlisted scripts declared here rather than WXT content scripts: WXT's
// content-script runtime alone would take a fifth of the 15 KB in-tab budget (ADR 0005, ADR 0027).
const inTab = { matches: [claudeCode.scope.matches], run_at: 'document_start' as const };

export default defineConfig({
  srcDir: 'src',
  manifest: {
    name: 'Tabtender',
    description: "Shows each coding agent session's title and live status in its browser tab.",
    // Session storage keeps the per-window records while the service worker sleeps (docs/adr/0030).
    permissions: ['storage'],
    // The pages the in-tab scripts already run on, so the background can see a session tab's URL and
    // tell when it leaves the sessions. It reaches no site beyond the content scripts' (docs/adr/0030).
    host_permissions: [claudeCode.scope.matches],
    // The toolbar icon that carries each window's badge.
    action: { default_title: 'Tabtender' },
    content_scripts: [
      // In the page's own world, before its scripts run, so it can tap a copy of its session data.
      { ...inTab, js: ['page-hook.js'], world: 'MAIN' },
      { ...inTab, js: ['tab-status.js'] },
    ],
  },
});
