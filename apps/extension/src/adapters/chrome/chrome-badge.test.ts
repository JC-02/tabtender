import { beforeEach, describe, expect, it } from 'vitest';
import { browser } from 'wxt/browser';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { ChromeBadge } from './chrome-badge.ts';

const tabIn = async (windowId: number) =>
  (await browser.tabs.create({ windowId, url: 'https://agent.test/' })).id as number;
const newWindow = async () => (await browser.windows.create())?.id as number;
const text = (tabId: number) => browser.action.getBadgeText({ tabId });

describe('ChromeBadge', () => {
  beforeEach(() => fakeBrowser.reset());

  it("sets the count on every tab of the window, so the toolbar shows that window's own count", async () => {
    const w1 = await newWindow();
    const w2 = await newWindow();
    const [a, b, c] = [await tabIn(w1), await tabIn(w1), await tabIn(w2)];
    await new ChromeBadge().show(w1, { count: 2, status: 'needs-input' });
    expect([await text(a), await text(b), await text(c)]).toEqual(['2', '2', '']);
    expect(await browser.action.getBadgeBackgroundColor({ tabId: a })).toEqual([217, 119, 6, 255]);
    expect(await browser.action.getBadgeTextColor({ tabId: a })).toBe('#111318');
  });

  it('clears the count when nothing in the window is lit', async () => {
    const w1 = await newWindow();
    const a = await tabIn(w1);
    const badge = new ChromeBadge();
    await badge.show(w1, { count: 1, status: 'done' });
    await badge.show(w1, { count: 0, status: null });
    expect(await text(a)).toBe('');
  });
});
