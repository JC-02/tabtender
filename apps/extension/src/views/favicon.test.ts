import { STATUSES, type Status } from '@tabtender/core';
import { describe, expect, it } from 'vitest';
import { faviconSvg, faviconUrl } from './favicon.ts';

// Values from the "Status icons · v1" board: shape, colour per theme, resting and lit.
const SHAPE = {
  circle: 'M8 2a6 6 0 1 1 0 12a6 6 0 1 1 0-12z',
  square:
    'M5 2.5h6A2.5 2.5 0 0 1 13.5 5v6a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 11V5A2.5 2.5 0 0 1 5 2.5z',
  triangle: 'M8 2.2l6.3 11H1.7z',
  bubble:
    'M3.5 2.5h9A1.5 1.5 0 0 1 14 4v6a1.5 1.5 0 0 1-1.5 1.5H7.2L4.5 13.8v-2.3h-1A1.5 1.5 0 0 1 2 10V4a1.5 1.5 0 0 1 1.5-1.5z',
};
const CHECK = 'M5.3 8.2l1.8 1.8 3.6-3.8';

const draw = (status: Status, lit = false, dot = 0) => {
  const svg = faviconSvg(status, lit, dot);
  if (svg === null) throw new Error(`${status} has no icon`);
  return svg;
};
const light = (svg: string) => svg.slice(0, svg.indexOf('@media'));
const dark = (svg: string) => svg.slice(svg.indexOf('@media'));

describe('faviconSvg', () => {
  it.each<readonly [Status, string, string, string]>([
    ['starting', SHAPE.circle, '#2563EB', '#60A5FA'],
    ['working', SHAPE.circle, '#2563EB', '#60A5FA'],
    ['watching', SHAPE.circle, '#2563EB', '#60A5FA'],
    ['needs-input', SHAPE.bubble, '#D97706', '#FBBF24'],
    ['done', SHAPE.circle, '#16A34A', '#4ADE80'],
    ['idle', SHAPE.circle, '#16A34A', '#4ADE80'],
    ['stopped', SHAPE.square, '#64748B', '#94A3B8'],
    ['failed', SHAPE.triangle, '#DC2626', '#F87171'],
  ])(
    'draws %s as its shape, in its light and dark colours',
    (status, shape, lightColour, darkColour) => {
      const svg = draw(status);
      expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 16 16"/);
      expect(svg).toContain(`data-status="${status}"`);
      expect(svg).toContain(`<path class="s" d="${shape}"`);
      expect(light(svg)).toContain(`--c:${lightColour}`);
      expect(dark(svg)).toContain('@media (prefers-color-scheme:dark)');
      expect(dark(svg)).toContain(`--c:${darkColour}`);
    },
  );

  it.each<readonly [Status, string]>([
    ['watching', 'M8 4.75V8l2.25 1.5'],
    ['needs-input', 'M6.4 5.3a1.6 1.6 0 1 1 2.3 1.4c-.45.25-.7.55-.7 1.05M8 9.6v.01'],
    ['done', CHECK],
    ['stopped', 'M6.5 5.75v4.5M9.5 5.75v4.5'],
    ['failed', 'M8 6.5v2.9M8 11.4v.01'],
  ])('draws the %s symbol', (status, glyph) => {
    expect(draw(status)).toContain(`<path class="g" d="${glyph}"`);
  });

  it('draws Starting dashed and almost empty, with no symbol', () => {
    const svg = draw('starting');
    expect(svg).toContain('style="fill-opacity:.04;stroke-dasharray:1.6 1.9"');
    expect(svg).not.toContain('class="g"');
  });

  it('rests as frosted glass: a light tint in light mode, a stronger one in dark mode', () => {
    const svg = draw('done');
    expect(light(svg)).toContain('--f:.14');
    expect(dark(svg)).toContain('--f:.2');
    expect(svg).not.toContain('class="h"');
  });

  it('lights as solid glass with a halo, the symbol in the lit glyph colour', () => {
    const svg = draw('done', true);
    expect(svg).toContain('data-lit="true"');
    expect(svg).toContain('<path class="h" d="');
    expect(light(svg)).toContain('--f:.95');
    expect(light(svg)).toContain('--g:#FFFFFF');
    expect(dark(svg)).toContain('--f:.95');
    expect(dark(svg)).toContain('--g:#111318');
  });

  it('draws the symbol in the status colour while resting', () => {
    const svg = draw('done');
    expect(light(svg)).toContain('--g:#16A34A');
    expect(dark(svg)).toContain('--g:#4ADE80');
  });

  it.each(
    STATUSES.filter((status) => !['needs-input', 'done', 'stopped', 'failed'].includes(status)),
  )('never lights %s', (status) => {
    const svg = faviconSvg(status, true);
    if (svg === null) return;
    expect(svg).toContain('data-lit="false"');
    expect(svg).not.toContain('class="h"');
  });

  it('dims Idle: a fainter outline and check', () => {
    const svg = draw('idle');
    expect(svg).toContain('style="fill-opacity:.06;stroke-opacity:.45"');
    expect(svg).toContain(`<path class="g" d="${CHECK}" style="opacity:.55"`);
  });

  it.each([
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 0],
    [7, 1],
  ])('lights Working dot %i as dot %i, the others faint', (dot, lit) => {
    const svg = draw('working', false, dot);
    const dots = ['M5.5 8h.01', 'M8 8h.01', 'M10.5 8h.01'].map((d, i) =>
      svg.includes(
        `<path class="g" d="${d}" style="stroke-width:2.2${i === lit ? '' : ';opacity:.35'}"/>`,
      ),
    );
    expect(dots).toEqual([true, true, true]);
  });

  it('starts Working at its first dot', () => {
    expect(faviconSvg('working', false)).toBe(faviconSvg('working', false, 0));
  });

  it('leaves Unknown to the page: no icon of its own', () => {
    expect(faviconSvg('unknown', false)).toBeNull();
    expect(faviconSvg('unknown', true)).toBeNull();
  });

  it('closes every element', () => {
    const svg = draw('needs-input', true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg.match(/<path /g)?.length).toBe(svg.match(/\/>/g)?.length);
  });
});

describe('faviconUrl', () => {
  it('is the icon as an SVG data URL', () => {
    expect(faviconUrl('done', true)).toBe(
      `data:image/svg+xml,${encodeURIComponent(draw('done', true))}`,
    );
  });

  it('is null where there is no icon', () => {
    expect(faviconUrl('unknown', false)).toBeNull();
  });
});
