// Tells the background what the tab shows (docs/adr/0029). Wraps the tab's own presenter, so it reports
// exactly when the tracker changes the title, status or light, and never more often. Reporting can't
// break the tab: an unreachable background or a reloaded extension is ignored.

import type { TabPresentation, TabPresenter } from '@tabtender/core';
import { type TabMessage, tabMessage } from '../../messages.ts';

export type SendMessage = (message: TabMessage) => Promise<unknown>;

export class ReportingPresenter implements TabPresenter {
  constructor(
    private readonly inner: TabPresenter,
    private readonly send: SendMessage,
  ) {}

  show(presentation: TabPresentation): void {
    this.inner.show(presentation);
    this.#report(presentation);
  }

  restore(): void {
    this.inner.restore();
    this.#report(null);
  }

  #report(tab: TabPresentation | null): void {
    try {
      this.send(tabMessage(tab)).catch(() => {});
    } catch {}
  }
}
