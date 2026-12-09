import { FakeBadge, InMemorySessionStore, sessionRecord } from '@tabtender/core/testing';
import { describe, expect, it } from 'vitest';
import { AttentionService } from './attention-service.ts';

describe('AttentionService', () => {
  it("shows each window's own lit tabs on its badge", async () => {
    const store = new InMemorySessionStore();
    const badge = new FakeBadge();
    await store.put(sessionRecord({ tabId: 1, windowId: 1, status: 'done', unread: true }));
    await store.put(sessionRecord({ tabId: 2, windowId: 1, status: 'needs-input', unread: true }));
    await store.put(sessionRecord({ tabId: 3, windowId: 2, status: 'working', unread: false }));
    const attention = new AttentionService(store, badge);
    await attention.recount(1);
    await attention.recount(2);
    expect(badge.shown).toEqual(
      new Map([
        [1, { count: 2, status: 'needs-input' }],
        [2, { count: 0, status: null }],
      ]),
    );
  });
});
