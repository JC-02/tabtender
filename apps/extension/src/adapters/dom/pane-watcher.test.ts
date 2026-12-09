// @vitest-environment happy-dom
import type { PageSnapshot } from '@tabtender/core';
import { claudeCode } from '@tabtender/provider-claude-code';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SIDEBAR } from '../../../e2e/mock-pane.ts';
import { watchPane } from './pane-watcher.ts';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const PANE = '<main data-testid="primary-pane"></main>';

let stop: () => void = () => {};
const on = {
  snapshot: vi.fn<(snapshot: PageSnapshot) => void>(),
  stopClicked: vi.fn(),
};
const lastSnapshot = () => on.snapshot.mock.lastCall?.[0];
const pane = () => document.querySelector('[data-testid="primary-pane"]') as Element;

beforeEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = SIDEBAR;
});

afterEach(() => stop());

const watch = () => {
  stop = watchPane(document, claudeCode.scope, on);
};

describe('watchPane', () => {
  it('reads the pane at once when it is there', () => {
    document.body.insertAdjacentHTML('beforeend', PANE);
    watch();
    expect(on.snapshot).toHaveBeenCalledTimes(1);
    expect(lastSnapshot()?.markers).toEqual([]);
  });

  it('waits for the pane, then reads it when it appears', async () => {
    watch();
    expect(on.snapshot).not.toHaveBeenCalled();
    document.body.insertAdjacentHTML('beforeend', PANE);
    await flush();
    expect(on.snapshot).toHaveBeenCalledTimes(1);
  });

  it('reads the pane again whenever it changes', async () => {
    document.body.insertAdjacentHTML('beforeend', PANE);
    watch();
    pane().innerHTML =
      '<div data-testid="code-prompt-stop"></div><p aria-live="polite">Working</p>';
    await flush();
    expect(lastSnapshot()).toEqual({
      markers: ['code-prompt-stop'],
      liveRegionTexts: ['Working'],
      labels: [],
      stopClicked: false,
    });
    (pane().querySelector('p') as Element).textContent = 'Claude finished the response';
    await flush();
    expect(lastSnapshot()?.liveRegionTexts).toEqual(['Claude finished the response']);
  });

  describe('skips changes that cannot change the snapshot, so a streaming reply costs little', () => {
    const CONVERSATION =
      '<main data-testid="primary-pane"><p class="a">Claude writes</p>' +
      '<p aria-live="polite">Working</p><button>Copy</button></main>';
    const element = (selector: string) => pane().querySelector(selector) as HTMLElement;
    const settled = async (change: () => void) => {
      document.body.insertAdjacentHTML('beforeend', CONVERSATION);
      watch();
      on.snapshot.mockClear();
      change();
      await flush();
    };

    it('skips text streaming into the conversation', async () => {
      await settled(() => {
        (element('p.a').firstChild as Text).data = 'Claude writes more';
        element('p.a').append(' and more');
      });
      expect(on.snapshot).not.toHaveBeenCalled();
    });

    it('skips class and style changes', async () => {
      await settled(() => {
        const text = element('p.a');
        text.className = 'b';
        text.style.color = 'red';
      });
      expect(on.snapshot).not.toHaveBeenCalled();
    });

    it.each<readonly [string, () => void]>([
      ['text in a live region', () => ((element('[aria-live]').firstChild as Text).data = 'Done')],
      ['text in a label', () => ((element('button').firstChild as Text).data = 'Stop')],
      ['an element added anywhere', () => element('p.a').append(document.createElement('div'))],
      ['an element removed', () => element('button').remove()],
      ['any other attribute', () => element('p.a').setAttribute('data-testid', 'code-prompt-stop')],
    ])('reads again for %s', async (_name, change) => {
      await settled(change);
      expect(on.snapshot).toHaveBeenCalledTimes(1);
    });
  });

  it('ignores changes outside the pane', async () => {
    document.body.insertAdjacentHTML('beforeend', PANE);
    watch();
    on.snapshot.mockClear();
    (document.querySelector('nav') as Element).append('Another session');
    await flush();
    expect(on.snapshot).not.toHaveBeenCalled();
  });

  it('follows a new pane that replaces it', async () => {
    document.body.insertAdjacentHTML('beforeend', PANE);
    watch();
    pane().remove();
    await flush();
    document.body.insertAdjacentHTML('beforeend', PANE);
    await flush();
    on.snapshot.mockClear();
    pane().innerHTML = '<p aria-live="polite">Working</p>';
    await flush();
    expect(lastSnapshot()?.liveRegionTexts).toEqual(['Working']);
  });

  it('records a click on Stop in the pane, or on anything inside it', () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<main data-testid="primary-pane"><div data-testid="code-prompt-stop"><svg><rect></rect></svg></div></main>',
    );
    watch();
    (pane().querySelector('rect') as Element).dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );
    expect(on.stopClicked).toHaveBeenCalledTimes(1);
  });

  it("ignores clicks elsewhere, including another session's Stop in the sidebar", () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<main data-testid="primary-pane"><button>Send</button></main>',
    );
    watch();
    (pane().querySelector('button') as HTMLElement).click();
    (document.querySelector('nav [data-testid="code-prompt-stop"]') as HTMLElement).click();
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(on.stopClicked).not.toHaveBeenCalled();
  });

  it('sees the click before the page can stop it from spreading', () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<main data-testid="primary-pane"><div data-testid="code-prompt-stop"></div></main>',
    );
    watch();
    const stopButton = pane().querySelector('div') as HTMLElement;
    stopButton.addEventListener('click', (event) => event.stopPropagation());
    stopButton.click();
    expect(on.stopClicked).toHaveBeenCalledTimes(1);
  });

  it('stops watching and listening when asked', async () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<main data-testid="primary-pane"><div data-testid="code-prompt-stop"></div></main>',
    );
    watch();
    stop();
    on.snapshot.mockClear();
    pane().append(document.createElement('p'));
    (pane().querySelector('div') as HTMLElement).click();
    pane().remove();
    await flush();
    expect(on.snapshot).not.toHaveBeenCalled();
    expect(on.stopClicked).not.toHaveBeenCalled();
  });
});
