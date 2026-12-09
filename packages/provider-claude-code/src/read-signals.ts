import type { PageSnapshot, Signals } from '@tabtender/core';
import { MARKER, TEXT } from './page.ts';

/** Turns a snapshot of the session pane into the core's signals (ADR 0022). */
export function readSignals({
  markers,
  liveRegionTexts,
  labels,
  stopClicked,
}: PageSnapshot): Signals {
  const shows = (marker: string) => markers.includes(marker);
  const announced = (text: string) => liveRegionTexts.includes(text);
  const stopButton = shows(MARKER.stopButton);

  return {
    needsInput:
      announced(TEXT.needsInput) ||
      labels.includes(TEXT.needsInput) ||
      announced(TEXT.proposingPlan) ||
      liveRegionTexts.some((text) => text.startsWith(TEXT.askingPrefix)),
    stopButton,
    working: announced(TEXT.working),
    // The finished announcement clears after a while, so a pane with nothing open has also finished.
    turnFinished:
      announced(TEXT.finished) ||
      !(stopButton || shows(MARKER.turnOpen) || shows(MARKER.bootChecklist)),
    stopRequested: stopClicked || liveRegionTexts.some((text) => text.endsWith(TEXT.stoppedSuffix)),
    // Unconfirmed until a new session is captured booting (fixtures/README.md).
    starting: false,
  };
}
