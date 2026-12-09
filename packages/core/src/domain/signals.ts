/**
 * A provider-neutral copy of what the session pane shows at one moment. The content script fills it
 * from the elements the adapter names; the adapter turns it into Signals. Plain data, so adapters are
 * pure functions tested against captured fixtures (docs/adr/0021-providers-read-a-page-snapshot.md).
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

/** The standard signals the status rules read, whatever the provider. */
export interface Signals {
  readonly needsInput: boolean;
  readonly agentRunning: boolean;
  readonly turnFinished: boolean;
  readonly stopped: boolean;
  readonly starting: boolean;
}
