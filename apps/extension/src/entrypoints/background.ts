// Humble entry point: wires Chrome's events into the session registry and the attention service, and
// holds no logic of its own. Covered by the browser tests, not unit tests (AGENTS.md, "Coverage policy").
import { claudeCode } from '@tabtender/provider-claude-code';
import { browser } from 'wxt/browser';
import { ChromeBadge } from '../adapters/chrome/chrome-badge.ts';
import { ChromeSessionStore } from '../adapters/chrome/chrome-session-store.ts';
import { ChromeTabControl } from '../adapters/chrome/chrome-tab-control.ts';
import { AttentionService } from '../application/attention-service.ts';
import { SessionRegistry } from '../application/session-registry.ts';
import { tabMessageFrom } from '../messages.ts';

export default defineBackground(() => {
  const store = new ChromeSessionStore();
  const attention = new AttentionService(store, new ChromeBadge());
  const registry = new SessionRegistry(
    [claudeCode],
    store,
    new ChromeTabControl(),
    attention,
    Date,
  );
  // A failed event leaves the state as the last good one; the next event carries on.
  const run = (task: Promise<void>) =>
    void task.catch((error) => console.warn('Tabtender:', error));

  browser.runtime.onMessage.addListener((message, sender) => {
    const tab = sender.tab;
    const report = tabMessageFrom(message);
    if (sender.id !== browser.runtime.id || report === undefined) return;
    if (tab?.id === undefined || sender.url === undefined) return;
    run(registry.report({ tabId: tab.id, windowId: tab.windowId, url: sender.url }, report.tab));
  });

  browser.tabs.onRemoved.addListener((tabId) => run(registry.closed(tabId)));
  browser.tabs.onAttached.addListener((tabId, { newWindowId }) =>
    run(registry.attached(tabId, newWindowId)),
  );
  browser.tabs.onReplaced.addListener((added, removed) => run(registry.replaced(added, removed)));
  browser.tabs.onUpdated.addListener((tabId, change, tab) => {
    if (change.discarded === true) run(registry.discarded(tabId));
    // A URL change in the app, or a new page loading. The URL is visible only on the sessions' own pages,
    // so a page elsewhere reads as no URL and drops the tab.
    if (change.url !== undefined || change.status === 'loading') {
      run(registry.navigated(tabId, tab.url ?? ''));
    }
    // Chrome may clear a tab's own badge when it loads a page: set it again.
    if (change.status === 'complete') run(attention.recount(tab.windowId));
  });
  // A new tab, or the window coming to the front, gets its window's badge.
  browser.tabs.onCreated.addListener((tab) => run(attention.recount(tab.windowId)));
  browser.windows.onFocusChanged.addListener((windowId) => {
    if (windowId !== browser.windows.WINDOW_ID_NONE) run(attention.recount(windowId));
  });
});
