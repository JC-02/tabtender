import { ATTENTION_ORDER } from '@tabtender/core';
import { describe, expect, it } from 'vitest';
import { badgeLook, badgeTextColor } from './badge.ts';

// WCAG relative luminance and contrast, worked out here independently of the code under test.
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r as number) + 0.7152 * (g as number) + 0.0722 * (b as number);
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi as number) + 0.05) / ((lo as number) + 0.05);
};

describe('badgeLook', () => {
  it('is empty with nothing lit', () => {
    expect(badgeLook({ count: 0, status: null })).toEqual({ text: '' });
  });

  it('shows the count in the colour of the most urgent status, as on its tab icon', () => {
    expect(badgeLook({ count: 3, status: 'needs-input' })).toEqual({
      text: '3',
      background: '#D97706',
      color: '#111318',
    });
    expect(badgeLook({ count: 1, status: 'failed' })).toMatchObject({ background: '#DC2626' });
    expect(badgeLook({ count: 1, status: 'stopped' })).toMatchObject({ background: '#64748B' });
    expect(badgeLook({ count: 1, status: 'done' })).toMatchObject({ background: '#16A34A' });
  });

  it.each(ATTENTION_ORDER)('the %s count is readable: text contrast at least 4.5:1', (status) => {
    const look = badgeLook({ count: 2, status });
    expect(contrast(look.background as string, look.color as string)).toBeGreaterThanOrEqual(4.5);
  });

  it('picks whichever text colour has the higher contrast, also near the crossover', () => {
    // Luminance about 0.185, just under the crossover (about 0.194), where white still reads better.
    expect(badgeTextColor('#777777')).toBe('#FFFFFF');
    expect(badgeTextColor('#808080')).toBe('#111318');
  });

  it('caps a large count so it fits the badge', () => {
    expect(badgeLook({ count: 99, status: 'done' }).text).toBe('99');
    expect(badgeLook({ count: 100, status: 'done' }).text).toBe('99+');
  });
});
