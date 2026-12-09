import type { PageSnapshot, TabPresentation } from '@tabtender/core';
import { FakeClock, FakeTabPresenter } from '@tabtender/core/testing';
import { claudeCode } from '@tabtender/provider-claude-code';
import { describe, expect, it, vi } from 'vitest';
import { fixture, snapshot } from '../../e2e/mock-pane.ts';
import { StatusTracker } from './status-tracker.ts';

const page = (name: string): PageSnapshot => ({ ...snapshot(name), stopClicked: false });

const WORKING = page('working');
const QUESTION = page('needs-input-question');
const FINISHED = page('finished');
// The Stop button without a working announcement matches no rule.
const UNMATCHED: PageSnapshot = { ...WORKING, liveRegionTexts: [], labels: [] };

const REQUEST = '/v1/code/sessions/session_a';

const session = (overrides: Record<string, unknown> = {}) => ({
  id: 'cse_1',
  title: 'Fix auth token refresh',
  worker_status: 'running',
  status_bucket: null,
  unread: false,
  ...overrides,
});

function setup() {
  const presenter = new FakeTabPresenter();
  const show = vi.spyOn(presenter, 'show');
  const clock = new FakeClock(1000);
  const tracker = new StatusTracker(claudeCode, presenter, clock);
  const shown = () => presenter.shown;
  return { tracker, presenter, show, clock, shown };
}

const as = (status: TabPresentation['status'], lit = false, title = 'Fix auth token refresh') => ({
  title,
  status,
  lit,
});

describe('StatusTracker', () => {
  it('shows nothing until the session data gives the tab a title', () => {
    const { tracker, show } = setup();
    tracker.snapshot(WORKING);
    expect(show).not.toHaveBeenCalled();
  });

  it('shows the title as soon as it is known, keeping the icon until the pane is read', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    expect(shown()).toEqual(as('unknown'));
  });

  it('shows the status the pane gives, once both are known, in either order', () => {
    const first = setup();
    first.tracker.snapshot(WORKING);
    first.tracker.sessionData(session(), REQUEST);
    expect(first.shown()).toEqual(as('working'));

    const second = setup();
    second.tracker.sessionData(session(), REQUEST);
    second.tracker.snapshot(WORKING);
    expect(second.shown()).toEqual(as('working'));
  });

  it('ignores session data the adapter does not understand', () => {
    const { tracker, show } = setup();
    tracker.sessionData({ unexpected: true }, REQUEST);
    tracker.snapshot(WORKING);
    expect(show).not.toHaveBeenCalled();
  });

  it('lights Needs input and Done as they arrive, and rests them when the tab is viewed', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.snapshot(QUESTION);
    expect(shown()).toEqual(as('needs-input', true));
    tracker.viewed();
    expect(shown()).toEqual(as('needs-input'));
    tracker.snapshot(WORKING);
    tracker.snapshot(FINISHED);
    expect(shown()).toEqual(as('done', true));
    tracker.viewed();
    expect(shown()).toEqual(as('idle'));
  });

  it('shows Stopped when the turn ends after a Stop click', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.stopClicked();
    expect(shown()).toEqual(as('working'));
    tracker.snapshot(FINISHED);
    expect(shown()).toEqual(as('stopped', true));
    tracker.viewed();
    expect(shown()).toEqual(as('idle'));
  });

  it('forgets the Stop click once the next turn starts', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.stopClicked();
    tracker.snapshot(FINISHED);
    tracker.snapshot(WORKING);
    tracker.snapshot(FINISHED);
    expect(shown()).toEqual(as('done', true));
  });

  it('keeps a Stop click made while the Stop control is still shown', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.stopClicked();
    tracker.snapshot(WORKING);
    tracker.snapshot(FINISHED);
    expect(shown()).toEqual(as('stopped', true));
  });

  it('does not light what it sees first: an opened tab is not a change', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(FINISHED);
    expect(shown()).toEqual(as('done'));
  });

  it('lights what it sees first when the platform says it is unread', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session({ unread: true }), REQUEST);
    tracker.snapshot(FINISHED);
    expect(shown()).toEqual(as('done', true));
  });

  it('shows Watching from the session data while the pane has no open turn', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(fixture('session-data/with-repo-watching.json').response, REQUEST);
    tracker.snapshot(FINISHED);
    expect(shown()?.status).toBe('watching');
  });

  it('shows Unknown when the pane matches no rule', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.snapshot(UNMATCHED);
    expect(shown()).toEqual(as('unknown'));
  });

  it('redraws only when the title, status or light changes', () => {
    const { tracker, show } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.snapshot(WORKING);
    tracker.sessionData(session(), REQUEST);
    tracker.viewed();
    expect(show).toHaveBeenCalledTimes(2);
  });

  it('takes a new title for the same session', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.sessionData(session({ title: 'Renamed' }), REQUEST);
    expect(shown()).toEqual(as('working', false, 'Renamed'));
  });

  it('starts afresh when the tab moves to another session', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.stopClicked();
    tracker.snapshot(FINISHED);
    expect(shown()).toEqual(as('stopped', true));
    tracker.sessionData(session({ id: 'cse_2', title: 'Other' }), REQUEST);
    expect(shown()).toEqual(as('done', false, 'Other'));
  });

  it('dates its records by the clock', () => {
    const { tracker, clock, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    clock.set(5000);
    tracker.snapshot(QUESTION);
    expect(tracker.record?.updatedAt).toBe(5000);
    expect(shown()?.status).toBe('needs-input');
  });

  it('gives the tab back and forgets the session when the tab leaves it', () => {
    const { tracker, presenter, show } = setup();
    tracker.navigating('https://claude.ai/code/cshk_a');
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.navigating('https://claude.ai/code');
    expect(presenter.restored).toBe(true);
    expect(tracker.record).toBeNull();
    show.mockClear();
    tracker.snapshot(FINISHED);
    tracker.viewed();
    expect(show).not.toHaveBeenCalled();
  });

  it('has nothing to give back on page load or a move before it showed anything', () => {
    const { tracker, presenter } = setup();
    const restore = vi.spyOn(presenter, 'restore');
    tracker.navigating('https://claude.ai/code/cshk_a');
    tracker.navigating('https://claude.ai/code');
    expect(restore).not.toHaveBeenCalled();
  });

  it('waits for the pane to show something before the first status, so an empty pane is not a change', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot({ markers: [], liveRegionTexts: [], labels: [], stopClicked: false });
    expect(shown()).toEqual(as('unknown'));
    expect(tracker.record).toBeNull();
    tracker.snapshot(QUESTION);
    expect(shown()).toEqual(as('needs-input'));
  });

  it('gives the tab back when the page moves to another path, and waits for that session', () => {
    const { tracker, presenter, shown } = setup();
    tracker.navigating('https://claude.ai/code/cshk_a');
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.navigating('https://claude.ai/code/cshk_b');
    expect(presenter.restored).toBe(true);
    expect(tracker.record).toBeNull();
    tracker.snapshot(FINISHED);
    expect(presenter.restored).toBe(true);
    tracker.sessionData(session({ id: 'cse_2', title: 'Other' }), REQUEST);
    expect(shown()).toEqual(as('done', false, 'Other'));
  });

  it('ignores session data while the page is not a session', () => {
    const { tracker, show } = setup();
    tracker.navigating('https://claude.ai/code');
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    expect(show).not.toHaveBeenCalled();
  });

  it('keeps the session when only the query or hash changes', () => {
    const { tracker, presenter, shown } = setup();
    tracker.navigating('https://claude.ai/code/cshk_a');
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.navigating('https://claude.ai/code/cshk_a?tab=diff#top');
    expect(presenter.restored).toBe(false);
    expect(shown()).toEqual(as('working'));
  });

  it('does not carry the Stop control it saw into the next session', () => {
    const { tracker, shown } = setup();
    tracker.navigating('https://claude.ai/code/cshk_a');
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.navigating('https://claude.ai/code/cshk_b');
    tracker.sessionData(session({ id: 'cse_2', title: 'Other' }), REQUEST);
    tracker.stopClicked();
    tracker.snapshot(WORKING);
    tracker.snapshot(FINISHED);
    expect(shown()).toEqual(as('done', true, 'Other'));
  });

  it('takes only the data of the session the page shows', () => {
    const { tracker, shown } = setup();
    tracker.navigating('https://claude.ai/code/session_a');
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.sessionData(session({ id: 'cse_b', title: 'Another' }), '/v1/code/sessions/session_b');
    expect(shown()).toEqual(as('working'));
  });

  it('records an emptied pane as Unknown, so viewing it does not bring back the old status', () => {
    const { tracker, shown } = setup();
    tracker.sessionData(session(), REQUEST);
    tracker.snapshot(WORKING);
    tracker.snapshot(FINISHED);
    tracker.snapshot({ markers: [], liveRegionTexts: [], labels: [], stopClicked: false });
    expect(tracker.record?.status).toBe('unknown');
    tracker.viewed();
    expect(shown()).toEqual(as('unknown'));
  });

  it('does nothing when viewed before a session is known', () => {
    const { tracker, show } = setup();
    tracker.viewed();
    expect(show).not.toHaveBeenCalled();
  });
});
