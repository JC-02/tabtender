// The status favicons from the "Status icons · v1" board: frosted glass at rest, lit glass when unread.
// One SVG carries both themes as CSS variables, so the icon follows the browser's light or dark mode
// without a redraw. Shapes and symbols say which status it is, whatever the colour.

import { type AttentionStatus, lightsUp, type Status } from '@tabtender/core';

const SHAPE = {
  circle: 'M8 2a6 6 0 1 1 0 12a6 6 0 1 1 0-12z',
  square:
    'M5 2.5h6A2.5 2.5 0 0 1 13.5 5v6a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 11V5A2.5 2.5 0 0 1 5 2.5z',
  triangle: 'M8 2.2l6.3 11H1.7z',
  bubble:
    'M3.5 2.5h9A1.5 1.5 0 0 1 14 4v6a1.5 1.5 0 0 1-1.5 1.5H7.2L4.5 13.8v-2.3h-1A1.5 1.5 0 0 1 2 10V4a1.5 1.5 0 0 1 1.5-1.5z',
};

/** Light and dark colour of each hue on the board. */
const HUE = {
  blue: ['#2563EB', '#60A5FA'],
  amber: ['#D97706', '#FBBF24'],
  green: ['#16A34A', '#4ADE80'],
  slate: ['#64748B', '#94A3B8'],
  red: ['#DC2626', '#F87171'],
} as const;

/** Light and dark: the symbol on lit glass, and the frosted glass's tint at rest. */
const LIT_GLYPH = ['#FFFFFF', '#111318'] as const;
const REST_TINT = [0.14, 0.2] as const;

const CHECK = 'M5.3 8.2l1.8 1.8 3.6-3.8';

interface Glyph {
  readonly d: string;
  readonly width?: number;
  readonly opacity?: number;
}

interface Look {
  readonly shape: string;
  readonly hue: keyof typeof HUE;
  readonly glyphs: readonly Glyph[];
  /** A fixed tint in both themes, in place of the frosted rest tint. */
  readonly tint?: number;
  readonly dash?: string;
  readonly outline?: number;
}

const DOTS = [5.5, 8, 10.5];

const working = (dot: number): Look => ({
  shape: SHAPE.circle,
  hue: 'blue',
  glyphs: DOTS.map((x, i) => ({ d: `M${x} 8h.01`, width: 2.2, opacity: i === dot % 3 ? 1 : 0.35 })),
});

const LOOK: Readonly<Record<Exclude<Status, 'unknown' | 'working'>, Look>> = {
  starting: { shape: SHAPE.circle, hue: 'blue', glyphs: [], tint: 0.04, dash: '1.6 1.9' },
  watching: { shape: SHAPE.circle, hue: 'blue', glyphs: [{ d: 'M8 4.75V8l2.25 1.5' }] },
  'needs-input': {
    shape: SHAPE.bubble,
    hue: 'amber',
    glyphs: [{ d: 'M6.4 5.3a1.6 1.6 0 1 1 2.3 1.4c-.45.25-.7.55-.7 1.05M8 9.6v.01' }],
  },
  done: { shape: SHAPE.circle, hue: 'green', glyphs: [{ d: CHECK }] },
  idle: {
    shape: SHAPE.circle,
    hue: 'green',
    glyphs: [{ d: CHECK, opacity: 0.55 }],
    tint: 0.06,
    outline: 0.45,
  },
  stopped: { shape: SHAPE.square, hue: 'slate', glyphs: [{ d: 'M6.5 5.75v4.5M9.5 5.75v4.5' }] },
  failed: { shape: SHAPE.triangle, hue: 'red', glyphs: [{ d: 'M8 6.5v2.9M8 11.4v.01' }] },
};

/** `.35` rather than `0.35`, to keep the icon short. */
const num = (n: number) => String(n).replace(/^0\./, '.');

const style = (rules: readonly (string | false)[]) => {
  const kept = rules.filter(Boolean);
  return kept.length > 0 ? ` style="${kept.join(';')}"` : '';
};

/** The theme's variables: --c the status colour, --g the symbol colour, --f the glass's fill. */
function theme(look: Look, lit: boolean, mode: 0 | 1): string {
  const colour = HUE[look.hue][mode];
  const glyph = lit ? LIT_GLYPH[mode] : colour;
  const fill = lit ? 0.95 : (look.tint ?? REST_TINT[mode]);
  return `svg{--c:${colour};--g:${glyph};--f:${num(fill)}}`;
}

/**
 * The tab icon for a status as SVG text; null for Unknown, which keeps the page's own favicon. Only the
 * four statuses that light up are ever drawn lit. `dot` is Working's step: which of its three dots is on.
 */
/** The light-theme colour of a lit status, shared with the toolbar badge so both read the same. */
export function statusColor(status: AttentionStatus): string {
  return HUE[LOOK[status].hue][0];
}

export function faviconSvg(status: Status, lit: boolean, dot = 0): string | null {
  if (status === 'unknown') return null;
  const look = status === 'working' ? working(dot) : LOOK[status];
  const on = lit && lightsUp(status);

  const css = [
    theme(look, on, 0),
    `@media (prefers-color-scheme:dark){${theme(look, on, 1)}}`,
    'path{stroke-linejoin:round}',
    '.h{fill:none;stroke:var(--c);stroke-width:3;stroke-opacity:.3}',
    '.s{fill:var(--c);fill-opacity:var(--f);stroke:var(--c);stroke-width:1.25}',
    '.g{fill:none;stroke:var(--g);stroke-width:1.5;stroke-linecap:round}',
  ].join('');
  const halo = on ? `<path class="h" d="${look.shape}"/>` : '';
  const glass = `<path class="s" d="${look.shape}"${style([
    look.tint !== undefined && `fill-opacity:${num(look.tint)}`,
    look.outline !== undefined && `stroke-opacity:${num(look.outline)}`,
    look.dash !== undefined && `stroke-dasharray:${look.dash}`,
  ])}/>`;
  const glyphs = look.glyphs
    .map(
      ({ d, width, opacity = 1 }) =>
        `<path class="g" d="${d}"${style([
          width !== undefined && `stroke-width:${num(width)}`,
          opacity !== 1 && `opacity:${num(opacity)}`,
        ])}/>`,
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" data-status="${status}" data-lit="${on}"><style>${css}</style>${halo}${glass}${glyphs}</svg>`;
}

/** The icon as a data URL for the tab's favicon link; null where the page keeps its own. */
export function faviconUrl(status: Status, lit: boolean, dot = 0): string | null {
  const svg = faviconSvg(status, lit, dot);
  return svg === null ? null : `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
