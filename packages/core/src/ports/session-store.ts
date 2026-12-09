import type { SessionRecord } from '../domain/session.ts';

/** Session records by tab. All state lives here, because a Manifest V3 service worker can stop at any time. */
export interface SessionStore {
  get(tabId: number): Promise<SessionRecord | undefined>;
  put(record: SessionRecord): Promise<void>;
  remove(tabId: number): Promise<void>;
  listByWindow(windowId: number): Promise<SessionRecord[]>;
}
