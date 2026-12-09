// The toolbar badge (docs/adr/0030): the count of lit tabs in the window, in the colour its most urgent
// tab shows. Chrome's badge takes colour values, not CSS variables, so the colours come from the favicon
// palette in code, like the favicon itself (docs/adr/0009). Text is the lit icon's light or dark symbol
// colour, whichever reads at 4.5:1 or more on that background (checked in the tests).

import type { Attention, LitStatus } from '@tabtender/core';
import { LIT_GLYPH, statusColor } from './favicon.ts';

const [WHITE, NEAR_BLACK] = LIT_GLYPH;
const TEXT: Readonly<Record<LitStatus, string>> = {
  'needs-input': NEAR_BLACK,
  failed: WHITE,
  stopped: WHITE,
  done: NEAR_BLACK,
};
const MAX_SHOWN = 99;

/** What to draw: an empty badge, or a count with its colours. */
export type BadgeLook =
  | { readonly text: '' }
  | { readonly text: string; readonly background: string; readonly color: string };

export function badgeLook({ count, status }: Attention): BadgeLook {
  if (status === null) return { text: '' };
  return {
    text: count > MAX_SHOWN ? `${MAX_SHOWN}+` : String(count),
    background: statusColor(status),
    color: TEXT[status],
  };
}
