// Humble entry point, in the page's own JavaScript world, before the page's scripts run: taps a copy of
// the page's session data responses and hands it to the content script. Logic lives in the tap
// (adapters/page/session-data-tap.ts); covered by the browser tests (AGENTS.md, "Coverage policy");
// budgets in ./AGENTS.md.
import { isSessionDataRequest } from '@tabtender/provider-claude-code';
import { installTap } from '../adapters/page/session-data-tap.ts';
import { sessionDataMessage } from '../messages.ts';

export default defineUnlistedScript({
  main() {
    installTap(window, isSessionDataRequest, (body, url) =>
      window.postMessage(sessionDataMessage(body, url), window.location.origin),
    );
  },
});
