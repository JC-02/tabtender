import { ORIGIN, SESSION_DATA_PATH, SESSION_PAGE_PATH } from './page.ts';

/** A claude.ai URL whose path matches the pattern; false for another site or an unparsable URL. */
function matches(url: URL | null, pattern: RegExp): boolean {
  return url?.origin === ORIGIN && pattern.test(url.pathname);
}

/** Pages are only ever absolute URLs, so a relative one is not a session page. */
export const isSessionPage = (url: string): boolean => matches(URL.parse(url), SESSION_PAGE_PATH);

/** The page's own requests may be relative to claude.ai. */
export const isSessionDataRequest = (url: string): boolean =>
  matches(URL.parse(url, ORIGIN), SESSION_DATA_PATH);
