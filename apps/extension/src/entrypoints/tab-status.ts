// Humble entry point, in the extension's isolated world: wires the pane watcher, the hook's messages and
// tab visibility into the status tracker, which drives the tab's title and icon. Covered by the browser
// tests (AGENTS.md, "Coverage policy"); budgets in ./AGENTS.md.
import { claudeCode } from '@tabtender/provider-claude-code';
import { DocumentTabPresenter } from '../adapters/dom/document-tab-presenter.ts';
import { watchPane } from '../adapters/dom/pane-watcher.ts';
import { StatusTracker } from '../application/status-tracker.ts';
import { sessionDataFrom } from '../messages.ts';

export default defineUnlistedScript({
  main() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const presenter = new DocumentTabPresenter(document, window, () => reducedMotion.matches);
    const tracker = new StatusTracker(claudeCode, presenter, Date);

    window.addEventListener('message', (event) => {
      const body = sessionDataFrom(event, window, window.location.origin);
      if (body !== undefined) tracker.sessionData(body);
    });

    // In-app moves between pages fire the Navigation API's navigate event before the URL changes, so the
    // next page's session data, whenever it arrives, is not thrown away.
    tracker.navigating(window.location.href);
    navigation.addEventListener('navigate', (event) => tracker.navigating(event.destination.url));

    watchPane(document, claudeCode.scope, {
      snapshot: (snapshot) => tracker.snapshot(snapshot),
      stopClicked: () => tracker.stopClicked(),
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') tracker.viewed();
    });
  },
});
