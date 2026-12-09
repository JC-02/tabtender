// Tabtender capture snippet: paste into DevTools (Console or Sources › Snippets) on a claude.ai/code
// session page. It only reads the session pane: it sends nothing, clicks nothing and changes nothing.
// It prints the pane as a PageSnapshot (the shape of fixtures/page/*.json) and copies it to the
// clipboard, and shows which part of each selector matched, to confirm the adapter's selectors.
// The selectors below must equal src/page.ts (src/devtools.test.ts checks them).
(() => {
  const PANE = '[data-testid="primary-pane"]';
  const MARKERS = {
    'code-prompt-stop': '[data-testid="code-prompt-stop"]',
    TurnStatusClayMark: '[data-testid="TurnStatusClayMark"], [class*="TurnStatusClayMark"]',
    'response-status-announcer': '[data-testid="response-status-announcer"]',
    'init-checklist': '[data-testid="init-checklist"]',
    'usage-limit-card-gauge': '[data-testid="usage-limit-card-gauge"]',
  };

  const pane = document.querySelector(PANE);
  if (!pane) {
    console.warn(`Tabtender: no session pane matches ${PANE}. Record what marks the pane instead.`);
    return;
  }

  const text = (element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim();
  const found = Object.entries(MARKERS).filter(([, selector]) => pane.querySelector(selector));
  const snapshot = {
    markers: found.map(([name]) => name),
    liveRegionTexts: [...pane.querySelectorAll('[aria-live]')].map(text).filter(Boolean),
    labels: [...pane.querySelectorAll('button, [role="status"]')]
      .map((element) => element.getAttribute('aria-label') || text(element))
      .filter(Boolean),
    // A snippet can't see earlier clicks: set this to true by hand if you pressed Stop this turn.
    stopClicked: false,
  };

  const matched = found.map(([name, selector]) => ({
    marker: name,
    matchedBy: selector
      .split(',')
      .find((part) => pane.querySelector(part.trim()))
      ?.trim(),
  }));

  console.log(JSON.stringify(snapshot, null, 2));
  console.table(matched);
  if (typeof copy === 'function') copy(JSON.stringify(snapshot, null, 2));
})();
