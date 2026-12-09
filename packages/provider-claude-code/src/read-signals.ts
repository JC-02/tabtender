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
    // A turn finishes only once nothing shows it open: an earlier turn's announcement can linger. The
    // finished announcement clears after a while, so an empty pane (no boot checklist) has finished too.
    turnFinished:
      !(stopButton || shows(MARKER.turnOpen)) &&
      (announced(TEXT.finished) || !shows(MARKER.bootChecklist)),
    // Stopped also needs the turn to finish (ADR 0022), so a lingering cut-off step can't stop an open one.
    stopRequested: stopClicked || liveRegionTexts.some((text) => text.endsWith(TEXT.stoppedSuffix)),
    // Unconfirmed until a new session is captured booting (fixtures/README.md).
    starting: false,
    // Failed also needs the turn to finish (ADR 0022), so a lingering error can't fail an open one. The
    // account-wide limit banner is never read: only the card in this session's transcript marks the limit.
    turnFailed: announced(TEXT.turnError),
    usageLimit: shows(MARKER.usageLimitCard),
  };
}
