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
