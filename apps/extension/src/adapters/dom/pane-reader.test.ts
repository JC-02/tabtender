// @vitest-environment happy-dom
/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { claudeCode } from '@tabtender/provider-claude-code';
import { describe, expect, it } from 'vitest';
import { paneContent, SIDEBAR, snapshot } from '../../../e2e/mock-pane.ts';
import { LABELS, LIVE_REGIONS, readPane } from './pane-reader.ts';

const captures = readdirSync(
  join(import.meta.dirname, '../../../../../packages/provider-claude-code/fixtures/page'),
)
  .map((name) => name.replace(/\.json$/, ''))
  .map((name) => [name, snapshot(name)] as const);

const { scope } = claudeCode;
const scoped = (names: readonly string[]) =>
  scope.markers.map(({ name }) => name).filter((name) => names.includes(name));

function pane(content: string): Element {
  document.body.innerHTML = `${SIDEBAR}<main data-testid="primary-pane">${content}</main>`;
  const found = document.querySelector(scope.paneSelector);
  if (found === null) throw new Error('no pane');
  return found;
}

describe('readPane', () => {
  it.each(captures)('reads the %s capture back as its snapshot', (_name, snapshot) => {
    const read = readPane(pane(paneContent(snapshot)), scope);
    const clicked = { ...read, stopClicked: snapshot.stopClicked };
    expect(clicked).toEqual({ ...snapshot, markers: scoped(snapshot.markers) });
    expect(claudeCode.readSignals(clicked)).toEqual(claudeCode.readSignals(snapshot));
  });

  it('reads nothing outside the pane', () => {
    expect(readPane(pane(''), scope)).toEqual({
      markers: [],
      liveRegionTexts: [],
      labels: [],
      stopClicked: false,
    });
  });

  it('reports markers in the adapter order, each once', () => {
    const read = readPane(
      pane(
        '<span class="TurnStatusClayMark_x"></span><div data-testid="code-prompt-stop"></div>' +
          '<div data-testid="code-prompt-stop"></div>',
      ),
      scope,
    );
    expect(read.markers).toEqual(['code-prompt-stop', 'TurnStatusClayMark']);
  });

  it('keeps live-region texts in page order, trimmed, without empty ones', () => {
    const read = readPane(
      pane(
        '<p aria-live="polite">  Claude is \n responding </p><p aria-live="assertive"> </p><p aria-live="off">Working</p>',
      ),
      scope,
    );
    expect(read.liveRegionTexts).toEqual(['Claude is responding', 'Working']);
  });

  it('reads button and status labels, preferring an accessible name', () => {
    const read = readPane(
      pane(
        '<button aria-label="Accept and use auto mode"><svg></svg></button><button>Reject</button>' +
          '<button></button><span role="status">Running</span>',
      ),
      scope,
    );
    expect(read.labels).toEqual(['Accept and use auto mode', 'Reject', 'Running']);
  });

  it('leaves the Stop click to the caller, who records it', () => {
    expect(readPane(pane(''), scope).stopClicked).toBe(false);
  });
});

// Fixtures are captured with the provider's DevTools snippet, so it must read the pane as this reader does.
describe('the Claude Code capture snippet', () => {
  const snippet = readFileSync(
    join(
      import.meta.dirname,
      '../../../../../packages/provider-claude-code/devtools/page-snapshot.js',
    ),
    'utf8',
  );

  it('reads live regions and labels with the same selectors, labels by aria-label first', () => {
    expect(snippet).toContain(`querySelectorAll('${LIVE_REGIONS}')`);
    expect(snippet).toContain(`querySelectorAll('${LABELS}')`);
    expect(snippet).toContain("getAttribute('aria-label') || text(element)");
  });
});
