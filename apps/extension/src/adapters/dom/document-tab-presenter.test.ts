// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentTabPresenter } from './document-tab-presenter.ts';

const PAGE_ICON = 'https://claude.ai/favicon.svg';

/** What an icon link shows: the status and light drawn in our SVG, or the href as is. */
function drawn(link: Element | null | undefined): string | null {
  const href = link?.getAttribute('href') ?? null;
  if (href === null || !href.startsWith('data:image/svg+xml,')) return href;
  const svg = decodeURIComponent(href.slice('data:image/svg+xml,'.length));
  const status = svg.match(/data-status="([^"]+)"/)?.[1];
  const lit = svg.match(/data-lit="([^"]+)"/)?.[1];
  const dot = svg.match(/style="stroke-width:2.2"/) ? svg.indexOf('style="stroke-width:2.2"') : -1;
  return `${status}${lit === 'true' ? ' lit' : ''}${dot >= 0 ? ` dot@${dot}` : ''}`;
}
const icons = () => Array.from(document.querySelectorAll('link[rel~="icon"]'), drawn);
const flush = () => new Promise((resolve) => queueMicrotask(() => resolve(undefined)));
const workingDot = () => icons()[0]?.split(' dot@')[1];

let reducedMotion = false;
// Every presenter is given back after its test, so no observer outlives it into the next one.
const created: DocumentTabPresenter[] = [];
const presenter = () => {
  const tab = new DocumentTabPresenter(document, globalThis, () => reducedMotion);
  created.push(tab);
  return tab;
};

beforeEach(() => {
  vi.useFakeTimers();
  reducedMotion = false;
  document.head.innerHTML = `<title>Claude Code</title><link rel="icon" href="${PAGE_ICON}">`;
});

afterEach(() => {
  for (const tab of created.splice(0)) tab.restore();
  vi.useRealTimers();
});

describe('DocumentTabPresenter', () => {
  it("puts the session title and status icon on the tab, in place of the page's", () => {
    presenter().show({ title: 'Fix auth', status: 'done', lit: true });
    expect(document.title).toBe('Fix auth');
    expect(icons()).toEqual(['done lit']);
  });

  it('adds an icon link when the page has none', () => {
    document.head.innerHTML = '<title>Claude Code</title>';
    const tab = presenter();
    tab.show({ title: 'Fix auth', status: 'stopped', lit: false });
    expect(icons()).toEqual(['stopped']);
    tab.restore();
    expect(icons()).toEqual([]);
  });

  it('covers every icon link the page has, including shortcut icons', () => {
    document.head.innerHTML +=
      '<link rel="shortcut icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/a.png">';
    presenter().show({ title: 'Fix auth', status: 'failed', lit: true });
    expect(icons()).toEqual(['failed lit', 'failed lit']);
    expect(document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href')).toBe(
      '/a.png',
    );
  });

  it("puts the page's own favicon back for Unknown, keeping the session title", () => {
    const tab = presenter();
    tab.show({ title: 'Fix auth', status: 'done', lit: false });
    tab.show({ title: 'Fix auth', status: 'unknown', lit: false });
    expect(icons()).toEqual([PAGE_ICON]);
    expect(document.title).toBe('Fix auth');
    tab.show({ title: 'Fix auth', status: 'needs-input', lit: true });
    expect(icons()).toEqual(['needs-input lit']);
  });

  it('gives back the original title and icon', () => {
    const tab = presenter();
    tab.show({ title: 'Fix auth', status: 'idle', lit: false });
    tab.restore();
    expect(document.title).toBe('Claude Code');
    expect(icons()).toEqual([PAGE_ICON]);
  });

  it('restores nothing it never changed', () => {
    presenter().restore();
    expect(document.title).toBe('Claude Code');
    expect(icons()).toEqual([PAGE_ICON]);
  });

  it('keeps its title when the page sets its own, and gives back the latest one', async () => {
    const tab = presenter();
    tab.show({ title: 'Fix auth', status: 'done', lit: false });
    document.title = 'Claude Code · new';
    await flush();
    expect(document.title).toBe('Fix auth');
    tab.restore();
    expect(document.title).toBe('Claude Code · new');
  });

  it("keeps its icon when the page changes or adds one, and gives back the page's latest", async () => {
    const tab = presenter();
    tab.show({ title: 'Fix auth', status: 'done', lit: false });
    document.querySelector('link')?.setAttribute('href', '/other.svg');
    document.head.insertAdjacentHTML('beforeend', '<link rel="icon" href="/added.svg">');
    await flush();
    expect(icons()).toEqual(['done', 'done']);
    tab.restore();
    expect(icons()).toEqual(['/other.svg', '/added.svg']);
  });

  it('gives back an icon link that had no href as it was', () => {
    document.head.innerHTML = '<title>Claude Code</title><link rel="icon">';
    const tab = presenter();
    tab.show({ title: 'Fix auth', status: 'done', lit: false });
    tab.restore();
    expect(document.querySelector('link')?.hasAttribute('href')).toBe(false);
  });

  it('ignores a page change made as it gives the tab back', async () => {
    const tab = presenter();
    tab.show({ title: 'Fix auth', status: 'done', lit: false });
    document.title = 'Page title';
    tab.restore();
    await flush();
    expect(document.title).toBe('Page title');
  });

  it('stops watching the page once it has given the tab back', async () => {
    const tab = presenter();
    tab.show({ title: 'Fix auth', status: 'done', lit: false });
    tab.restore();
    document.title = 'Page title';
    await flush();
    expect(document.title).toBe('Page title');
  });

  it('can show again after giving the tab back', () => {
    const tab = presenter();
    tab.show({ title: 'Fix auth', status: 'done', lit: false });
    tab.restore();
    tab.show({ title: 'Next', status: 'watching', lit: false });
    expect(document.title).toBe('Next');
    expect(icons()).toEqual(['watching']);
  });

  describe("Working's dots", () => {
    it('step once a second while Working', () => {
      const tab = presenter();
      tab.show({ title: 'Fix auth', status: 'working', lit: false });
      const first = workingDot();
      vi.advanceTimersByTime(1000);
      const second = workingDot();
      vi.advanceTimersByTime(1000);
      const third = workingDot();
      vi.advanceTimersByTime(1000);
      expect(new Set([first, second, third]).size).toBe(3);
      expect(workingDot()).toBe(first);
    });

    it('stop, and start again from the first dot, when the status changes', () => {
      const tab = presenter();
      tab.show({ title: 'Fix auth', status: 'working', lit: false });
      const first = workingDot();
      vi.advanceTimersByTime(1000);
      tab.show({ title: 'Fix auth', status: 'needs-input', lit: true });
      expect(vi.getTimerCount()).toBe(0);
      tab.show({ title: 'Fix auth', status: 'working', lit: false });
      expect(workingDot()).toBe(first);
    });

    it('keep stepping through a title change, on one timer', () => {
      const tab = presenter();
      tab.show({ title: 'Fix auth', status: 'working', lit: false });
      tab.show({ title: 'Renamed', status: 'working', lit: false });
      expect(vi.getTimerCount()).toBe(1);
    });

    it('stand still with reduced motion', () => {
      reducedMotion = true;
      presenter().show({ title: 'Fix auth', status: 'working', lit: false });
      expect(vi.getTimerCount()).toBe(0);
    });

    it('run no timer for any other status', () => {
      const tab = presenter();
      for (const status of [
        'starting',
        'watching',
        'needs-input',
        'done',
        'idle',
        'stopped',
        'failed',
        'unknown',
      ] as const) {
        tab.show({ title: 'Fix auth', status, lit: true });
        expect(vi.getTimerCount()).toBe(0);
      }
    });

    it('stop when the tab is given back', () => {
      const tab = presenter();
      tab.show({ title: 'Fix auth', status: 'working', lit: false });
      tab.restore();
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
