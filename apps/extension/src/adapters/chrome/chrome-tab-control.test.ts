import { beforeEach, describe, expect, it, vi } from 'vitest';
import { browser } from 'wxt/browser';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { ChromeTabControl } from './chrome-tab-control.ts';

describe('ChromeTabControl', () => {
  beforeEach(() => fakeBrowser.reset());

  it('asks Chrome not to unload the tab to save memory', async () => {
    const update = vi.spyOn(browser.tabs, 'update');
    const tab = await browser.tabs.create({ url: 'https://agent.test/' });
    await new ChromeTabControl().keepLoaded(tab.id as number);
    expect(update).toHaveBeenCalledWith(tab.id, { autoDiscardable: false });
  });

  it('lets Chrome unload the tab again once released', async () => {
    const update = vi.spyOn(browser.tabs, 'update');
    await new ChromeTabControl().release(4);
    expect(update).toHaveBeenCalledWith(4, { autoDiscardable: true });
  });

  it('ignores a tab that closed in the meantime', async () => {
    vi.spyOn(browser.tabs, 'update').mockRejectedValue(new Error('No tab with id: 9'));
    await expect(new ChromeTabControl().keepLoaded(9)).resolves.toBeUndefined();
    await expect(new ChromeTabControl().release(9)).resolves.toBeUndefined();
  });
});
