// The one message between the page hook (main world) and the content script: a copy of the session data
// the page loaded. Window messages are the only channel between the two worlds (Architecture tab). The
// content script accepts it only from its own window and origin; it is read-only data either way.

export const HOOK_SOURCE = 'tabtender:page-hook';

export interface SessionDataMessage {
  readonly source: typeof HOOK_SOURCE;
  readonly body: unknown;
}

export function sessionDataMessage(body: unknown): SessionDataMessage {
  return { source: HOOK_SOURCE, body };
}

/** The session data a window message carries, if it came from our hook in this window and origin. */
export function sessionDataFrom(event: MessageEvent, self: unknown, origin: string): unknown {
  if (event.source !== self || event.origin !== origin) return undefined;
  const data: unknown = event.data;
  if (typeof data !== 'object' || data === null) return undefined;
  if (!('source' in data) || data.source !== HOOK_SOURCE || !('body' in data)) return undefined;
  return data.body;
}
