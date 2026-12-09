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
  paneGone: vi.fn(),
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

  it('ignores changes outside the pane', async () => {
    document.body.insertAdjacentHTML('beforeend', PANE);
    watch();
    on.snapshot.mockClear();
    (document.querySelector('nav') as Element).append('Another session');
    await flush();
    expect(on.snapshot).not.toHaveBeenCalled();
  });

  it('says when the pane goes, and follows a new pane that replaces it', async () => {
    document.body.insertAdjacentHTML('beforeend', PANE);
    watch();
    pane().remove();
    await flush();
    expect(on.paneGone).toHaveBeenCalledTimes(1);
    document.body.insertAdjacentHTML('beforeend', PANE);
    await flush();
    on.snapshot.mockClear();
    pane().innerHTML = '<p aria-live="polite">Working</p>';
    await flush();
    expect(lastSnapshot()?.liveRegionTexts).toEqual(['Working']);
  });

  it('says the pane went only once', async () => {
    document.body.insertAdjacentHTML('beforeend', PANE);
    watch();
    pane().remove();
    await flush();
    document.body.append('more page');
    await flush();
    expect(on.paneGone).toHaveBeenCalledTimes(1);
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
    pane().append('change');
    (pane().querySelector('div') as HTMLElement).click();
    pane().remove();
    await flush();
    expect(on.snapshot).not.toHaveBeenCalled();
    expect(on.stopClicked).not.toHaveBeenCalled();
    expect(on.paneGone).not.toHaveBeenCalled();
  });
});
