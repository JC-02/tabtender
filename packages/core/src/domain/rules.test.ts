import { describe, expect, it } from 'vitest';
import { sessionData, signals } from '../testing/fake-browser.ts';
import { classify, type RuleInput, type Verdict } from './rules.ts';

const page = signals;
const session = sessionData;

const input = (overrides: Partial<RuleInput> = {}): RuleInput => ({
  unloaded: false,
  page: page(),
  session: null,
  ...overrides,
});

// Each spike capture in packages/provider-claude-code/fixtures, written as the normalized signals the
// adapter is expected to produce from it (step 2 tests that mapping). Session-data captures assume a
// page with no open turn, as the fixtures README says.
const fixtures: ReadonlyArray<readonly [string, RuleInput, Verdict]> = [
  ['page/finished.json', input({ page: page({ turnFinished: true }) }), { status: 'done' }],
  [
    'page/working.json',
    input({ page: page({ stopButton: true, working: true }) }),
    { status: 'working' },
  ],
  [
    'page/needs-input-question.json',
    input({ page: page({ needsInput: true, stopButton: true }) }),
    { status: 'needs-input' },
  ],
  [
    'page/needs-input-plan.json',
    input({ page: page({ needsInput: true }) }),
    { status: 'needs-input' },
  ],
  [
    'page/stopped-by-user.json',
    input({ page: page({ turnFinished: true, stopRequested: true }) }),
    { status: 'stopped' },
  ],
  [
    'page/worker-crash.json',
    input({ page: page({ turnFinished: true, stopRequested: true }) }),
    { status: 'stopped' },
  ],
  [
    'page/usage-limit.json',
    input({ page: page({ turnFinished: true, turnFailed: true, usageLimit: true }) }),
    { status: 'failed', reason: 'usage-limit' },
  ],
  [
    'session-data/no-repo-blocked.json',
    input({ session: session({ bucket: 'blocked', workerIdle: true }) }),
    { status: 'needs-input' },
  ],
  [
    'session-data/with-repo-watching.json',
    input({ session: session({ bucket: 'working', workerIdle: true }) }),
    { status: 'watching' },
  ],
];

describe('classify: the spike captures', () => {
  it.each(fixtures)('%s', (_fixture, given, expected) => {
    expect(classify(given)).toEqual(expected);
  });
});

describe('classify: each rule on its own', () => {
  it.each<readonly [string, RuleInput, Verdict]>([
    [
      'an unloaded tab is Unknown, cause unloaded',
      input({ unloaded: true }),
      { status: 'unknown', cause: 'unloaded' },
    ],
    [
      'a needs-input page signal is Needs input',
      input({ page: page({ needsInput: true }) }),
      { status: 'needs-input' },
    ],
    [
      'a blocked session is Needs input',
      input({ session: session({ bucket: 'blocked' }) }),
      { status: 'needs-input' },
    ],
    [
      'Stop button and a working signal is Working',
      input({ page: page({ stopButton: true, working: true }) }),
      { status: 'working' },
    ],
    [
      'a working bucket with an idle worker and no Stop button is Watching',
      input({ session: session({ bucket: 'working', workerIdle: true }) }),
      { status: 'watching' },
    ],
    [
      'a finished turn after a Stop request is Stopped',
      input({ page: page({ turnFinished: true, stopRequested: true }) }),
      { status: 'stopped' },
    ],
    [
      'a failed bucket is Failed, reason platform',
      input({ session: session({ bucket: 'failed' }) }),
      { status: 'failed', reason: 'platform' },
    ],
    [
      'a reached usage limit is Failed, reason usage-limit',
      input({ session: session({ usageLimitReached: true }) }),
      { status: 'failed', reason: 'usage-limit' },
    ],
    [
      'a turn that ended in an error is Failed, reason platform',
      input({ page: page({ turnFinished: true, turnFailed: true }) }),
      { status: 'failed', reason: 'platform' },
    ],
    [
      'a turn that ended in an error with the usage-limit card is Failed, reason usage-limit',
      input({ page: page({ turnFinished: true, turnFailed: true, usageLimit: true }) }),
      { status: 'failed', reason: 'usage-limit' },
    ],
    ['a finished turn is Done', input({ page: page({ turnFinished: true }) }), { status: 'done' }],
    [
      'a booting session is Starting',
      input({ page: page({ starting: true }) }),
      { status: 'starting' },
    ],
    [
      'no signals and no session data is Unknown, cause unmatched',
      input(),
      { status: 'unknown', cause: 'unmatched' },
    ],
  ])('%s', (_name, given, expected) => {
    expect(classify(given)).toEqual(expected);
  });
});

describe('classify: priority conflicts', () => {
  it.each<readonly [string, RuleInput, Verdict]>([
    [
      'unloaded wins over everything, because its signals are stale',
      input({
        unloaded: true,
        page: page({ needsInput: true, stopButton: true, working: true }),
        session: session({ bucket: 'failed' }),
      }),
      { status: 'unknown', cause: 'unloaded' },
    ],
    [
      'Stop button + working + needs input is Needs input',
      input({ page: page({ needsInput: true, stopButton: true, working: true }) }),
      { status: 'needs-input' },
    ],
    [
      'a blocked session wins over a working page',
      input({
        page: page({ stopButton: true, working: true }),
        session: session({ bucket: 'blocked' }),
      }),
      { status: 'needs-input' },
    ],
    [
      'needs input wins over a failed session',
      input({ page: page({ needsInput: true }), session: session({ bucket: 'failed' }) }),
      { status: 'needs-input' },
    ],
    [
      'Working wins over Watching session data',
      input({
        page: page({ stopButton: true, working: true }),
        session: session({ bucket: 'working', workerIdle: true }),
      }),
      { status: 'working' },
    ],
    [
      'Working wins over a failed session',
      input({
        page: page({ stopButton: true, working: true }),
        session: session({ bucket: 'failed' }),
      }),
      { status: 'working' },
    ],
    [
      'Working wins over a Stop request while the turn is still open',
      input({ page: page({ stopButton: true, working: true, stopRequested: true }) }),
      { status: 'working' },
    ],
    [
      'Watching wins over a finished turn (waiting on CI after the turn)',
      input({
        page: page({ turnFinished: true }),
        session: session({ bucket: 'working', workerIdle: true }),
      }),
      { status: 'watching' },
    ],
    [
      'Stopped wins over Watching session data',
      input({
        page: page({ turnFinished: true, stopRequested: true }),
        session: session({ bucket: 'working', workerIdle: true }),
      }),
      { status: 'stopped' },
    ],
    [
      'Stopped wins over a failed session',
      input({
        page: page({ turnFinished: true, stopRequested: true }),
        session: session({ bucket: 'failed' }),
      }),
      { status: 'stopped' },
    ],
    [
      'Failed wins over a finished turn',
      input({ page: page({ turnFinished: true }), session: session({ bucket: 'failed' }) }),
      { status: 'failed', reason: 'platform' },
    ],
    [
      'a usage limit is the reason when the bucket also failed',
      input({ session: session({ bucket: 'failed', usageLimitReached: true }) }),
      { status: 'failed', reason: 'usage-limit' },
    ],
    [
      'an error on the page without the card is a platform failure, not Done',
      input({ page: page({ turnFinished: true, turnFailed: true }) }),
      { status: 'failed', reason: 'platform' },
    ],
    [
      'Stopped wins over an error on the page',
      input({ page: page({ turnFinished: true, stopRequested: true, turnFailed: true }) }),
      { status: 'stopped' },
    ],
    [
      'an error on the page wins over Watching session data',
      input({
        page: page({ turnFinished: true, turnFailed: true }),
        session: session({ bucket: 'working', workerIdle: true }),
      }),
      { status: 'failed', reason: 'platform' },
    ],
    [
      'Needs input wins over an error on the page',
      input({ page: page({ needsInput: true, turnFailed: true, usageLimit: true }) }),
      { status: 'needs-input' },
    ],
    [
      'Working wins over an error on the page',
      input({ page: page({ stopButton: true, working: true, turnFailed: true }) }),
      { status: 'working' },
    ],
    [
      'the page says usage limit even when session data says platform failure',
      input({
        page: page({ turnFinished: true, turnFailed: true, usageLimit: true }),
        session: session({ bucket: 'failed' }),
      }),
      { status: 'failed', reason: 'usage-limit' },
    ],
    [
      'a usage limit in the session data is the reason for an error on the page',
      input({
        page: page({ turnFinished: true, turnFailed: true }),
        session: session({ usageLimitReached: true }),
      }),
      { status: 'failed', reason: 'usage-limit' },
    ],
    [
      'the usage-limit card is the reason when the session data says the bucket failed',
      input({ page: page({ usageLimit: true }), session: session({ bucket: 'failed' }) }),
      { status: 'failed', reason: 'usage-limit' },
    ],
    [
      'Stopped wins over Starting (a crashed worker restarting)',
      input({ page: page({ turnFinished: true, stopRequested: true, starting: true }) }),
      { status: 'stopped' },
    ],
    [
      'Done wins over Starting',
      input({ page: page({ turnFinished: true, starting: true }) }),
      { status: 'done' },
    ],
    [
      'Failed wins over Starting',
      input({ page: page({ starting: true }), session: session({ bucket: 'failed' }) }),
      { status: 'failed', reason: 'platform' },
    ],
  ])('%s', (_name, given, expected) => {
    expect(classify(given)).toEqual(expected);
  });
});

describe('classify: signals that are not enough on their own', () => {
  it.each<readonly [string, RuleInput]>([
    ['the Stop button alone', input({ page: page({ stopButton: true }) })],
    ['a working signal without the Stop button', input({ page: page({ working: true }) })],
    ['a Stop request before the turn ends', input({ page: page({ stopRequested: true }) })],
    ['the usage-limit card without an error', input({ page: page({ usageLimit: true }) })],
    [
      'an error announced while the turn is still open',
      input({ page: page({ turnFailed: true, usageLimit: true }) }),
    ],
    [
      'a working bucket with a busy worker',
      input({ session: session({ bucket: 'working', workerIdle: false }) }),
    ],
    [
      'a working bucket with an unknown worker',
      input({ session: session({ bucket: 'working', workerIdle: null }) }),
    ],
    [
      'an idle worker without a working bucket',
      input({ session: session({ bucket: 'review_ready', workerIdle: true }) }),
    ],
    [
      'Watching session data while the Stop button shows',
      input({
        page: page({ stopButton: true }),
        session: session({ bucket: 'working', workerIdle: true }),
      }),
    ],
    [
      'a completed bucket (no captured rule yet)',
      input({ session: session({ bucket: 'completed' }) }),
    ],
  ])('%s is Unknown, cause unmatched', (_name, given) => {
    expect(classify(given)).toEqual({ status: 'unknown', cause: 'unmatched' });
  });
});
