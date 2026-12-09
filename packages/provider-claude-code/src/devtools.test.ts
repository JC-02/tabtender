/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { claudeCode } from './adapter.ts';

// The capture snippet is pasted into DevTools, so it can't import the adapter: it carries its own copy of
// the selectors. These tests keep that copy equal to the adapter's.
const snippet = readFileSync(new URL('../devtools/page-snapshot.js', import.meta.url), 'utf8');
const { scope } = claudeCode;
// Biome writes the snippet's strings in single quotes, and a key in quotes only when it needs them.
const quoted = (text: string) => `'${text}'`;
const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('the page snapshot snippet', () => {
  it('reads only the session pane', () => {
    expect(snippet).toContain(quoted(scope.paneSelector));
  });

  it.each(scope.markers)('looks for $name with the adapter selector', ({ name, selector }) => {
    expect(snippet).toMatch(new RegExp(`'?${literal(name)}'?: ${literal(quoted(selector))}`));
  });

  it('records no Stop click itself, since a snippet cannot see past clicks', () => {
    expect(snippet).toContain('stopClicked: false');
  });

  it('only reads the page', () => {
    for (const forbidden of ['fetch(', 'XMLHttpRequest', 'sendBeacon', '.click(', 'innerHTML =']) {
      expect(snippet).not.toContain(forbidden);
    }
  });
});
