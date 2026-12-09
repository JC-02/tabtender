// The toolbar badge (docs/adr/0030): the count of lit tabs in the window, in the colour its most urgent
// tab shows. Chrome's badge takes colour values, not CSS variables, so the colours come from the favicon
// palette in code, like the favicon itself (docs/adr/0009). The text colour is whichever of white or near
// black reads better on that background.

import type { Attention } from '@tabtender/core';
import { statusColor } from './favicon.ts';

const LIGHT_TEXT = '#FFFFFF';
const DARK_TEXT = '#111318';
const MAX_SHOWN = 99;

export interface BadgeLook {
  readonly text: string;
  readonly background?: string;
  readonly color?: string;
}

export function badgeLook({ count, status }: Attention): BadgeLook {
  if (status === null) return { text: '' };
  const background = statusColor(status);
  return {
    text: count > MAX_SHOWN ? `${MAX_SHOWN}+` : String(count),
    background,
    color: luminance(background) > LIGHT_TEXT_BELOW ? DARK_TEXT : LIGHT_TEXT,
  };
}

/** Above this luminance, near-black text has more contrast than white (the two meet at about 0.18). */
const LIGHT_TEXT_BELOW = 0.18;

/** WCAG relative luminance of a #RRGGBB colour. */
function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
