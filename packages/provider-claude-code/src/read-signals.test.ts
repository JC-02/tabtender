/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { classify, type PageSnapshot, type Signals } from '@tabtender/core';
import { signals } from '@tabtender/core/testing';
import { describe, expect, it } from 'vitest';
import { readSignals } from './read-signals.ts';

const pageFixture = (name: string) =>
  JSON.parse(readFileSync(new URL(`../fixtures/page/${name}`, import.meta.url), 'utf8'));

// A pane mid-turn, and one with no turn open.
const OPEN_TURN = ['code-working-line', 'TurnStatusClayMark'];
const IDLE_PANE = ['response-status-announcer', 'side-panel-toggle', 'code-working-line'];

const snapshot = (overrides: Partial<PageSnapshot> = {}): PageSnapshot => ({
  markers: OPEN_TURN,
  liveRegionTexts: [],
  labels: [],
  stopClicked: false,
  ...overrides,
});

describe('readSignals: the spike captures', () => {
  // Exactly the signals the core's fixture table uses (packages/core/src/domain/rules.test.ts).
  it.each<readonly [string, Signals]>([
    ['finished.json', signals({ turnFinished: true })],
    ['working.json', signals({ stopButton: true, working: true })],
    ['needs-input-question.json', signals({ needsInput: true, stopButton: true })],
    ['needs-input-plan.json', signals({ needsInput: true })],
    ['stopped-by-user.json', signals({ turnFinished: true, stopRequested: true })],
    ['worker-crash.json', signals({ turnFinished: true, stopRequested: true })],
    ['usage-limit.json', signals({ turnFinished: true, turnFailed: true, usageLimit: true })],
  ])('page/%s', (name, expected) => {
    const { snapshot: captured, expected: status } = pageFixture(name);
    const read = readSignals(captured);
    expect(read).toEqual(expected);
    expect(classify({ unloaded: false, page: read, session: null }).status).toBe(status);
  });
});

describe('readSignals: each signal on its own', () => {
  it.each<readonly [string, PageSnapshot]>([
    ['a "Needs your input" announcement', snapshot({ liveRegionTexts: ['Needs your input'] })],
    ['a "Needs your input" status label', snapshot({ labels: ['Needs your input'] })],
    ['a question announcement', snapshot({ liveRegionTexts: ['Claude is asking: <question>'] })],
    ['a plan proposal', snapshot({ liveRegionTexts: ['Proposing plan'] })],
  ])('%s needs input', (_name, given) => {
    expect(readSignals(given)).toEqual(signals({ needsInput: true }));
  });

  it.each<readonly [string, PageSnapshot, Partial<Signals>]>([
    [
      'the Stop button marker is the Stop button',
      snapshot({ markers: [...OPEN_TURN, 'code-prompt-stop'] }),
      { stopButton: true },
    ],
    [
      'a "Working" announcement is working',
      snapshot({ liveRegionTexts: ['Working'] }),
      { working: true },
    ],
    [
      'a recorded Stop click requests a stop',
      snapshot({ stopClicked: true }),
      { stopRequested: true },
    ],
    [
      'a step announcement ending in Stopped requests a stop',
      snapshot({ liveRegionTexts: ['<step summary> Stopped'] }),
      { stopRequested: true },
    ],
  ])('%s', (_name, given, expected) => {
    expect(readSignals(given)).toEqual(signals(expected));
  });

  it('a "Working" status label alone is not working', () => {
    expect(readSignals(snapshot({ labels: ['Working'] })).working).toBe(false);
  });

  it('the finished announcement finishes the turn even while the boot checklist shows', () => {
    expect(
      readSignals(
        snapshot({
          markers: ['init-checklist'],
          liveRegionTexts: ['Claude finished the response'],
        }),
      ).turnFinished,
    ).toBe(true);
  });

  it.each<readonly [string, readonly string[]]>([
    ['the Stop button', ['code-prompt-stop']],
    ['the turn mark', OPEN_TURN],
  ])(
    'a lingering finished or stopped announcement does not end a turn that %s shows is open',
    (_name, markers) => {
      const read = readSignals(
        snapshot({
          markers,
          liveRegionTexts: [
            'Claude finished the response',
            '<step summary> Stopped',
            'Claude is responding',
          ],
        }),
      );
      expect(read.turnFinished).toBe(false);
      expect(classify({ unloaded: false, page: read, session: null }).status).toBe('unknown');
    },
  );

  it('a pane with no Stop button, turn mark or boot checklist has finished its turn', () => {
    expect(readSignals(snapshot({ markers: IDLE_PANE })).turnFinished).toBe(true);
  });

  it.each<readonly [string, string]>([
    ['the Stop button', 'code-prompt-stop'],
    ['the turn mark', 'TurnStatusClayMark'],
    ['the boot checklist', 'init-checklist'],
  ])('a pane showing %s has not finished its turn', (_name, marker) => {
    expect(readSignals(snapshot({ markers: [marker] })).turnFinished).toBe(false);
  });

  it.each(['Stopped', 'Stopped <step summary>', '<step summary>Stopped'])(
    '"%s" is not a cut-off step',
    (text) => {
      expect(readSignals(snapshot({ liveRegionTexts: [text] })).stopRequested).toBe(false);
    },
  );

  it.each([
    'Needs your input now',
    'claude is asking: <question>',
    'Asking: <question>',
    'Proposing plan soon',
    'Working on it',
  ])('"%s" is not a status announcement', (text) => {
    expect(readSignals(snapshot({ liveRegionTexts: [text] }))).toEqual(signals());
  });

  it('the error announcement ends the turn in an error', () => {
    const read = readSignals(
      snapshot({
        markers: IDLE_PANE,
        liveRegionTexts: ['Claude’s response stopped with an error'],
      }),
    );
    expect(read).toEqual(signals({ turnFinished: true, turnFailed: true }));
    expect(classify({ unloaded: false, page: read, session: null })).toEqual({
      status: 'failed',
      reason: 'platform',
    });
  });

  it('the usage-limit card in the pane is the usage-limit signal', () => {
    expect(
      readSignals(snapshot({ markers: [...IDLE_PANE, 'usage-limit-card-gauge'] })).usageLimit,
    ).toBe(true);
  });

  it.each<readonly [string, readonly string[]]>([
    ['the Stop button', ['code-prompt-stop']],
    ['the turn mark', OPEN_TURN],
  ])(
    'a lingering error announcement does not fail a turn that %s shows is open',
    (_name, markers) => {
      expect(
        readSignals(
          snapshot({ markers, liveRegionTexts: ['Claude’s response stopped with an error'] }),
        ).turnFailed,
      ).toBe(false);
    },
  );

  it.each([
    "Claude's response stopped with an error",
    'Claude’s response stopped with an error.',
    'Weekly limit reached · Get more usage to keep working · Resets <date>',
  ])('"%s" is not a failed turn', (text) => {
    expect(readSignals(snapshot({ markers: IDLE_PANE, liveRegionTexts: [text] })).turnFailed).toBe(
      false,
    );
  });

  it('a finished tab showing only the account-wide limit banner stays Done', () => {
    const read = readSignals(
      snapshot({
        markers: IDLE_PANE,
        liveRegionTexts: ['Weekly limit reached · Get more usage to keep working · Resets <date>'],
        labels: ['Weekly limit reached'],
      }),
    );
    expect(read).toEqual(signals({ turnFinished: true }));
    expect(classify({ unloaded: false, page: read, session: null }).status).toBe('done');
  });

  it('never reports Starting until a new session is captured, even with the boot checklist', () => {
    expect(readSignals(snapshot({ markers: ['init-checklist'] })).starting).toBe(false);
  });
});
