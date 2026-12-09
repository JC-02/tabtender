// Checks every captured fixture is well formed, so adapter tests can rely on them.
/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { isStatus } from '@tabtender/core';
import { describe, expect, it } from 'vitest';

const dir = (kind: string) => new URL(`../fixtures/${kind}/`, import.meta.url);
const load = (kind: string) =>
  readdirSync(dir(kind))
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => ({ name, fixture: JSON.parse(readFileSync(new URL(name, dir(kind)), 'utf8')) }));

const isStringList = (value: unknown) =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const expectCommonFields = (fixture: Record<string, unknown>) => {
  expect(typeof fixture.description).toBe('string');
  expect(fixture.capturedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(isStatus(fixture.expected)).toBe(true);
};

describe('page snapshot fixtures', () => {
  const fixtures = load('page');

  it('cover every page state captured in the spike', () => {
    expect(fixtures.map((f) => f.name)).toEqual([
      'finished.json',
      'needs-input-plan.json',
      'needs-input-question.json',
      'stopped-by-user.json',
      'usage-limit.json',
      'worker-crash.json',
      'working.json',
    ]);
  });

  it.each(fixtures)('$name is a well-formed page snapshot', ({ fixture }) => {
    expectCommonFields(fixture);
    const { snapshot } = fixture;
    expect(Object.keys(snapshot).sort()).toEqual([
      'labels',
      'liveRegionTexts',
      'markers',
      'stopClicked',
    ]);
    expect(isStringList(snapshot.markers)).toBe(true);
    expect(isStringList(snapshot.liveRegionTexts)).toBe(true);
    expect(isStringList(snapshot.labels)).toBe(true);
    expect(typeof snapshot.stopClicked).toBe('boolean');
  });
});

describe('session data fixtures', () => {
  const fixtures = load('session-data');

  it('cover the spike captures and the live wrapped response', () => {
    expect(fixtures.map((f) => f.name)).toEqual([
      'no-repo-blocked.json',
      'with-repo-watching.json',
      'wrapped-response.json',
    ]);
  });

  it.each(fixtures)('$name keeps the fields the adapter maps', ({ fixture }) => {
    expectCommonFields(fixture);
    // The live site wraps the session in response_shape (wrapped-response.json).
    expect(fixture.response.response_shape ?? fixture.response).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        title: expect.any(String),
        status_bucket: expect.any(String),
        worker_status: expect.any(String),
        unread: expect.any(Boolean),
        config: expect.objectContaining({ sources: expect.any(Array) }),
        external_metadata: expect.objectContaining({ current_branches: expect.any(Object) }),
      }),
    );
  });
});
