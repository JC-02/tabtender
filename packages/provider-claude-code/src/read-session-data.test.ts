/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { classify, type SessionData } from '@tabtender/core';
import { sessionData, signals } from '@tabtender/core/testing';
import { describe, expect, it } from 'vitest';
import { readSessionData } from './read-session-data.ts';

const response = (name: string) =>
  JSON.parse(readFileSync(new URL(`../fixtures/session-data/${name}`, import.meta.url), 'utf8'));

// The fixtures README: session-data captures assume a page with no open turn.
const noOpenTurn = signals();

const minimal = { id: 'cse_1', title: '<title>' };

const data = (overrides: Partial<SessionData> = {}): SessionData =>
  sessionData({ sessionId: 'cse_1', ...overrides });

describe('readSessionData: the spike captures', () => {
  it.each<readonly [string, SessionData]>([
    [
      'no-repo-blocked.json',
      data({
        sessionId: 'cse_<id>',
        environmentId: 'env_<id>',
        bucket: 'blocked',
        workerIdle: true,
        statusLine: '<text>',
      }),
    ],
    [
      'with-repo-watching.json',
      data({
        sessionId: 'cse_<id>',
        repo: '<owner>/<repo>',
        branch: 'main',
        environmentId: 'env_<id>',
        bucket: 'working',
        workerIdle: true,
        statusLine: '<text>',
      }),
    ],
    [
      'wrapped-response.json',
      data({
        sessionId: 'cse_<id>',
        environmentId: 'env_<id>',
        bucket: 'blocked',
        workerIdle: true,
        statusLine: '<text>',
      }),
    ],
  ])('session-data/%s', (name, expected) => {
    const captured = response(name);
    const read = readSessionData(captured.response);
    expect(read).toEqual(expected);
    expect(classify({ unloaded: false, page: noOpenTurn, session: read }).status).toBe(
      captured.expected,
    );
  });
});

describe('readSessionData: shapes it refuses', () => {
  it.each<readonly [string, unknown]>([
    ['null', null],
    ['a string', 'session'],
    ['an array', [minimal]],
    ['no id', { title: '<title>' }],
    ['a numeric id', { id: 1, title: '<title>' }],
    ['no title', { id: 'cse_1' }],
    ['a wrapper that is not an object', { response_shape: 'x' }],
    ['a wrapped session with no title', { response_shape: { id: 'cse_1' } }],
    ['a heartbeat check', { checks_enabled: true, results: [] }],
  ])('%s is not session data', (_name, body) => {
    expect(readSessionData(body)).toBeNull();
  });
});

describe('readSessionData: each field', () => {
  it('reads only an id and title as a session with nothing else known', () => {
    expect(readSessionData(minimal)).toEqual(data());
  });

  it.each([
    ['working', 'working'],
    ['blocked', 'blocked'],
    ['review_ready', 'review_ready'],
    ['completed', 'completed'],
    ['failed', 'failed'],
    ['paused', null],
    [7, null],
  ])('status_bucket %j reads as %j', (bucket, expected) => {
    expect(readSessionData({ ...minimal, status_bucket: bucket })?.bucket).toBe(expected);
  });

  it.each([
    ['idle', true],
    ['running', false],
    [null, null],
  ])('worker_status %j reads as workerIdle %j', (status, expected) => {
    expect(readSessionData({ ...minimal, worker_status: status })?.workerIdle).toBe(expected);
  });

  it('takes the repo from the first outcome with git info', () => {
    const config = {
      outcomes: [{ type: 'other' }, { git_info: { repo: 'a/b' } }, { git_info: { repo: 'c/d' } }],
    };
    expect(readSessionData({ ...minimal, config })?.repo).toBe('a/b');
  });

  it.each<readonly [string, unknown]>([
    ['no config', undefined],
    ['no outcomes', {}],
    ['outcomes that are not a list', { outcomes: 'a/b' }],
    ['a repo that is not text', { outcomes: [{ git_info: { repo: 3 } }] }],
  ])('%s gives no repo', (_name, config) => {
    expect(readSessionData({ ...minimal, config })?.repo).toBeNull();
  });

  it('takes the branch from the first current branch', () => {
    const external_metadata = { current_branches: { '': 'feature', other: 'main' } };
    expect(readSessionData({ ...minimal, external_metadata })?.branch).toBe('feature');
  });

  it.each<readonly [string, unknown]>([
    ['no metadata', undefined],
    ['no current branches', {}],
    ['a branch that is not text', { current_branches: { '': 4 } }],
  ])('%s gives no branch', (_name, external_metadata) => {
    expect(readSessionData({ ...minimal, external_metadata })?.branch).toBeNull();
  });

  it('reads the environment, unread flag and status line', () => {
    expect(
      readSessionData({
        ...minimal,
        environment_id: 'env_1',
        unread: true,
        status_line: '<text>',
      }),
    ).toEqual(data({ environmentId: 'env_1', unread: true, statusLine: '<text>' }));
  });

  it('ignores fields of the wrong type', () => {
    expect(
      readSessionData({ ...minimal, environment_id: 5, unread: 'yes', status_line: false }),
    ).toEqual(data());
  });

  it('never reports a usage limit until one is captured', () => {
    const rate_limit_info = { status: 'rejected' };
    expect(
      readSessionData({ ...minimal, external_metadata: { rate_limit_info } })?.usageLimitReached,
    ).toBe(false);
  });
});
