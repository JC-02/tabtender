import { ORIGIN, SESSION_DATA_PATH, SESSION_ID_PREFIX, SESSION_PAGE_PATH } from './page.ts';

/** A claude.ai URL whose path matches the pattern; false for another site or an unparsable URL. */
function matches(url: URL | null, pattern: RegExp): boolean {
  return url?.origin === ORIGIN && pattern.test(url.pathname);
}

/** Pages are only ever absolute URLs, so a relative one is not a session page. */
export const isSessionPage = (url: string): boolean => matches(URL.parse(url), SESSION_PAGE_PATH);

const lastSegment = (url: string) => URL.parse(url, ORIGIN)?.pathname.split('/').pop();

/**
 * A session_ page and its session data request share the id (seen live, 2026-12-09). A cshk_ page names
 * no session_ id, so its data is taken as is (spike captures).
 */
export function isSessionDataFor(requestUrl: string, pageUrl: string): boolean {
  const page = lastSegment(pageUrl);
  return !page?.startsWith(SESSION_ID_PREFIX) || page === lastSegment(requestUrl);
}

/** The page's own requests may be relative to claude.ai. */
export const isSessionDataRequest = (url: string): boolean =>
  matches(URL.parse(url, ORIGIN), SESSION_DATA_PATH);
