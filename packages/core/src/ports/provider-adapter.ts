import type { ProviderId, SessionData } from '../domain/session.ts';
import type { PageSnapshot, Signals } from '../domain/signals.ts';

/** A marker the content script looks for, and the CSS selector that finds it in the pane. */
export interface Marker {
  /** The name the snapshot reports, e.g. 'code-prompt-stop'. */
  readonly name: string;
  readonly selector: string;
}

/** What the content script watches for this provider. */
export interface WatchScope {
  /** Match pattern for the provider's session pages, e.g. 'https://example.com/code/*'. */
  readonly matches: string;
  /** CSS selector of the session's own pane; nothing outside it is read. */
  readonly paneSelector: string;
  /** Markers to look for inside the pane. */
  readonly markers: readonly Marker[];
  /** CSS selector of the provider's Stop control, whose clicks the snapshot records. */
  readonly stopSelector: string;
}

/** All knowledge of one provider's pages. Everything else sees only the domain types. */
export interface ProviderAdapter {
  readonly id: ProviderId;
  /** Accent for extension UI only, never for status icons. */
  readonly accentColor: string;
  readonly scope: WatchScope;
  isSessionPage(url: string): boolean;
  isSessionDataRequest(url: string): boolean;
  /** Whether a session data request is for the session the page shows, so other sessions' data is left out. */
  isSessionDataFor(requestUrl: string, pageUrl: string): boolean;
  readSignals(snapshot: PageSnapshot): Signals;
  /** Maps the page's own session data response; null when it isn't one this adapter understands. */
  readSessionData(body: unknown): SessionData | null;
}
