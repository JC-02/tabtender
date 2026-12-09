/**
 * A provider-neutral copy of what the session pane shows at one moment. The content script fills it
 * from the elements the adapter names; the adapter turns it into Signals. Plain data, so adapters are
 * pure functions tested against captured fixtures (docs/adr/0020-providers-read-a-page-snapshot.md).
 */
export interface PageSnapshot {
  /** Markers found in the pane, such as test ids or component names (e.g. 'code-prompt-stop'). */
  readonly markers: readonly string[];
  /** Non-empty live-region announcements, in page order. */
  readonly liveRegionTexts: readonly string[];
  /** Button and status texts in the pane. */
  readonly labels: readonly string[];
  /** The user clicked the provider's Stop control during the current turn. */
  readonly stopClicked: boolean;
}

/**
 * The standard signals the status rules read, whatever the provider. The adapter decides each one from a
 * page snapshot; the rules in rules.ts never see provider strings or selectors (docs/adr/0022).
 */
export interface Signals {
  /** A question or plan approval is waiting on the user. */
  readonly needsInput: boolean;
  /** The provider's Stop control is shown. It stays during a question, so it never decides Working alone. */
  readonly stopButton: boolean;
  /** The page announces that the agent is working. */
  readonly working: boolean;
  /** A turn has ended. Not set for a session that has had no turn yet, such as one still booting. */
  readonly turnFinished: boolean;
  /** The user pressed Stop this turn, or a step was cut off. Stopped once the turn also ends. */
  readonly stopRequested: boolean;
  /** The session is booting. Unconfirmed: seen once in the spike captures. */
  readonly starting: boolean;
  /** The page announced that the turn ended in an error. Failed once the turn also ends. */
  readonly turnFailed: boolean;
  /** The provider shows that a usage limit stopped the session. Read only for a failed turn. */
  readonly usageLimit: boolean;
}
