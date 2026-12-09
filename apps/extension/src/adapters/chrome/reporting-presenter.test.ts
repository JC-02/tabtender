import { FakeTabPresenter } from '@tabtender/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { tabMessage } from '../../messages.ts';
import { ReportingPresenter } from './reporting-presenter.ts';

const presentation = { title: 'Fix the login redirect', status: 'working', lit: false } as const;

describe('ReportingPresenter', () => {
  it('shows the presentation in the tab and reports it to the background', () => {
    const inner = new FakeTabPresenter();
    const send = vi.fn(async () => undefined);
    new ReportingPresenter(inner, send).show(presentation);
    expect(inner.shown).toEqual(presentation);
    expect(send).toHaveBeenCalledExactlyOnceWith(tabMessage(presentation));
  });

  it('restores the tab and reports that it left its session', () => {
    const inner = new FakeTabPresenter();
    inner.show(presentation);
    const send = vi.fn(async () => undefined);
    new ReportingPresenter(inner, send).restore();
    expect(inner.restored).toBe(true);
    expect(send).toHaveBeenCalledExactlyOnceWith(tabMessage(null));
  });

  it('keeps showing the tab when the background is unreachable or the extension was reloaded', async () => {
    const inner = new FakeTabPresenter();
    // An unhandled rejection here would fail the test run.
    const presenter = new ReportingPresenter(inner, () =>
      Promise.reject(new Error('Receiving end does not exist')),
    );
    presenter.show(presentation);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const thrower = new ReportingPresenter(inner, () => {
      throw new Error('Extension context invalidated');
    });
    expect(() => thrower.show(presentation)).not.toThrow();
    expect(inner.shown).toEqual(presentation);
    expect(() => thrower.restore()).not.toThrow();
    expect(inner.restored).toBe(true);
  });
});
