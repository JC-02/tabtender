// @vitest-environment happy-dom
/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PageSnapshot } from '@tabtender/core';
import { claudeCode } from '@tabtender/provider-claude-code';
import { describe, expect, it } from 'vitest';
import { paneContent, SIDEBAR } from '../../../e2e/mock-pane.ts';
import { readPane } from './pane-reader.ts';

// Under happy-dom, import.meta.url is not a file URL, so resolve from this file's directory.
const fixtures = join(
  import.meta.dirname,
  '../../../../../packages/provider-claude-code/fixtures/page',
);
const captures = readdirSync(fixtures).map((name) => {
  const { snapshot } = JSON.parse(readFileSync(join(fixtures, name), 'utf8')) as {
    snapshot: PageSnapshot;
  };
  return [name, snapshot] as const;
});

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
