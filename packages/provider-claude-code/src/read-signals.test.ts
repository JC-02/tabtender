/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { classify, type PageSnapshot, type Signals } from '@tabtender/core';
import { describe, expect, it } from 'vitest';
import { readSignals } from './read-signals.ts';

const pageFixture = (name: string) =>
  JSON.parse(readFileSync(new URL(`../fixtures/page/${name}`, import.meta.url), 'utf8'));

const quiet: Signals = {
  needsInput: false,
  stopButton: false,
  working: false,
  turnFinished: false,
  stopRequested: false,
  starting: false,
};
const signals = (overrides: Partial<Signals> = {}): Signals => ({ ...quiet, ...overrides });

const snapshot = (overrides: Partial<PageSnapshot> = {}): PageSnapshot => ({
  markers: ['response-status-announcer', 'side-panel-toggle', 'code-working-line'],
  liveRegionTexts: [],
  labels: [],
  stopClicked: false,
  ...overrides,
});

const OPEN_TURN = ['code-working-line', 'TurnStatusClayMark'];

describe('readSignals: the spike captures', () => {
  // Exactly the signals the core's fixture table uses (packages/core/src/domain/rules.test.ts).
  it.each<readonly [string, Signals]>([
    ['finished.json', signals({ turnFinished: true })],
    ['working.json', signals({ stopButton: true, working: true })],
    ['needs-input-question.json', signals({ needsInput: true, stopButton: true })],
    ['needs-input-plan.json', signals({ needsInput: true })],
    ['stopped-by-user.json', signals({ turnFinished: true, stopRequested: true })],
    ['worker-crash.json', signals({ turnFinished: true, stopRequested: true })],
  ])('page/%s', (name, expected) => {
    const { snapshot: captured, expected: status } = pageFixture(name);
    const read = readSignals(captured);
    expect(read).toEqual(expected);
    expect(classify({ unloaded: false, page: read, session: null }).status).toBe(status);
  });
});

describe('readSignals: each signal on its own', () => {
  it.each<readonly [string, PageSnapshot]>([
    [
      'a "Needs your input" announcement',
      snapshot({ markers: OPEN_TURN, liveRegionTexts: ['Needs your input'] }),
    ],
    [
      'a "Needs your input" status label',
      snapshot({ markers: OPEN_TURN, labels: ['Needs your input'] }),
    ],
    [
      'a question announcement',
      snapshot({ markers: OPEN_TURN, liveRegionTexts: ['Claude is asking: <question>'] }),
    ],
    ['a plan proposal', snapshot({ markers: OPEN_TURN, liveRegionTexts: ['Proposing plan'] })],
  ])('%s needs input', (_name, given) => {
    expect(readSignals(given)).toEqual(signals({ needsInput: true }));
  });

  it('the Stop button marker is the Stop button', () => {
    expect(readSignals(snapshot({ markers: [...OPEN_TURN, 'code-prompt-stop'] }))).toEqual(
      signals({ stopButton: true }),
    );
  });

  it('a "Working" announcement is working', () => {
    expect(readSignals(snapshot({ markers: OPEN_TURN, liveRegionTexts: ['Working'] }))).toEqual(
      signals({ working: true }),
    );
  });

  it('a "Working" status label alone is not working', () => {
    expect(readSignals(snapshot({ markers: OPEN_TURN, labels: ['Working'] })).working).toBe(false);
  });

  it('the finished announcement finishes the turn, whatever else is shown', () => {
    expect(
      readSignals(
        snapshot({
          markers: [...OPEN_TURN, 'code-prompt-stop', 'init-checklist'],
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
    expect(readSignals(snapshot()).turnFinished).toBe(true);
  });

  it.each<readonly [string, string]>([
    ['the Stop button', 'code-prompt-stop'],
    ['the turn mark', 'TurnStatusClayMark'],
    ['the boot checklist', 'init-checklist'],
  ])('a pane showing %s has not finished its turn', (_name, marker) => {
    expect(readSignals(snapshot({ markers: [marker] })).turnFinished).toBe(false);
  });

  it('a recorded Stop click requests a stop', () => {
    expect(readSignals(snapshot({ markers: OPEN_TURN, stopClicked: true }))).toEqual(
      signals({ stopRequested: true }),
    );
  });

  it('a step announcement ending in Stopped requests a stop', () => {
    expect(
      readSignals(snapshot({ markers: OPEN_TURN, liveRegionTexts: ['<step summary> Stopped'] })),
    ).toEqual(signals({ stopRequested: true }));
  });

  it.each(['Stopped', 'Stopped <step summary>', '<step summary>Stopped'])(
    '"%s" is not a cut-off step',
    (text) => {
      expect(
        readSignals(snapshot({ markers: OPEN_TURN, liveRegionTexts: [text] })).stopRequested,
      ).toBe(false);
    },
  );

  it.each([
    'Needs your input now',
    'claude is asking: <question>',
    'Asking: <question>',
    'Proposing plan soon',
    'Working on it',
  ])('"%s" is not a status announcement', (text) => {
    expect(readSignals(snapshot({ markers: OPEN_TURN, liveRegionTexts: [text] }))).toEqual(quiet);
  });

  it('never reports Starting until a new session is captured, even with the boot checklist', () => {
    expect(readSignals(snapshot({ markers: ['init-checklist'] })).starting).toBe(false);
  });
});
