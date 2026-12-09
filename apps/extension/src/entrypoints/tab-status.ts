// Humble entry point, in the extension's isolated world: wires the pane watcher, the hook's messages and
// tab visibility into the status tracker, which drives the tab's title and icon and reports them to the
// background. Covered by the browser
// tests (AGENTS.md, "Coverage policy"); budgets in ./AGENTS.md.
import { claudeCode } from '@tabtender/provider-claude-code';
import type { Browser } from 'wxt/browser';
import { ReportingPresenter } from '../adapters/chrome/reporting-presenter.ts';
import { DocumentTabPresenter } from '../adapters/dom/document-tab-presenter.ts';
import { watchPane } from '../adapters/dom/pane-watcher.ts';
import { StatusTracker } from '../application/status-tracker.ts';
import { sessionDataFrom } from '../messages.ts';

// Chrome's own global, not WXT's cross-browser shim: the shim costs in-tab bytes we don't have (./AGENTS.md).
declare const chrome: typeof Browser;

export default defineUnlistedScript({
  main() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const presenter = new ReportingPresenter(
      new DocumentTabPresenter(document, window, () => reducedMotion.matches),
      (message) => chrome.runtime.sendMessage(message),
    );
    const tracker = new StatusTracker(claudeCode, presenter, Date);

    window.addEventListener('message', (event) => {
      const data = sessionDataFrom(event, window, window.location.origin);
      if (data !== undefined) tracker.sessionData(data.body, data.url);
    });

    // In-app moves change the URL without a page load. Following the committed URL (not the navigate
    // event) leaves cancelled navigations and downloads alone; data for the old page is matched away.
    tracker.navigating(window.location.href);
    navigation.addEventListener('currententrychange', () =>
      tracker.navigating(window.location.href),
    );

    watchPane(document, claudeCode.scope, {
      snapshot: (snapshot) => tracker.snapshot(snapshot),
      stopClicked: () => tracker.stopClicked(),
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') tracker.viewed();
    });
  },
});
