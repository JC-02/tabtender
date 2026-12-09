import { isStatus, type TabPresentation } from '@tabtender/core';

// The one message between the page hook (main world) and the content script: a copy of the session data
// the page loaded. Window messages are the only channel between the two worlds (Architecture tab). The
// content script accepts it only from its own window and origin; it is read-only data either way.

export const HOOK_SOURCE = 'tabtender:page-hook';

interface SessionDataMessage {
  readonly source: typeof HOOK_SOURCE;
  /** The page's request, so the data can be matched to the page's own session. */
  readonly url: string;
  readonly body: unknown;
}

export function sessionDataMessage(body: unknown, url: string): SessionDataMessage {
  return { source: HOOK_SOURCE, url, body };
}

/** The session data and request URL a window message carries, if our hook in this window sent it. */
export function sessionDataFrom(
  event: MessageEvent,
  self: unknown,
  origin: string,
): { url: string; body: unknown } | undefined {
  if (event.source !== self || event.origin !== origin) return undefined;
  const data: unknown = event.data;
  if (typeof data !== 'object' || data === null) return undefined;
  if (!('source' in data) || data.source !== HOOK_SOURCE || !('body' in data)) return undefined;
  if (!('url' in data) || typeof data.url !== 'string') return undefined;
  return { url: data.url, body: data.body };
}

// The one message from a tab to the background (docs/adr/0029): what the tab now shows, or null once the
// tab left its session. Sent only when that changes. The sender's tab and window come from Chrome, not
// from the message. The version lets an old tab and a new background tell each other apart after an update.

export const TAB_MESSAGE_VERSION = 1;

export interface TabMessage {
  readonly v: typeof TAB_MESSAGE_VERSION;
  readonly tab: TabPresentation | null;
}

export function tabMessage(tab: TabPresentation | null): TabMessage {
  return { v: TAB_MESSAGE_VERSION, tab };
}

const isPresentation = (value: unknown): value is TabPresentation =>
  typeof value === 'object' &&
  value !== null &&
  'title' in value &&
  typeof value.title === 'string' &&
  'status' in value &&
  isStatus(value.status) &&
  'lit' in value &&
  typeof value.lit === 'boolean';

/** What a tab reported, if the value is a tab message of this version. */
export function tabMessageFrom(value: unknown): { tab: TabPresentation | null } | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  if (!('v' in value) || value.v !== TAB_MESSAGE_VERSION || !('tab' in value)) return undefined;
  if (value.tab !== null && !isPresentation(value.tab)) return undefined;
  return { tab: value.tab };
}
