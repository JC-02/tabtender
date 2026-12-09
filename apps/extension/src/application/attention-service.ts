// Keeps each window's toolbar badge in step with its own lit tabs (docs/adr/0030).

import { attentionOf, type Badge, type SessionStore } from '@tabtender/core';

export class AttentionService {
  constructor(
    private readonly store: SessionStore,
    private readonly badge: Badge,
  ) {}

  async recount(windowId: number): Promise<void> {
    await this.badge.show(windowId, attentionOf(await this.store.listByWindow(windowId)));
  }
}
