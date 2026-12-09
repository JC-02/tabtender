import { describe, expect, it } from 'vitest';
import { checkBranchName } from './repo-rules.mjs';

describe('checkBranchName', () => {
  it.each([
    'repo-rules-and-guards',
    'status-favicon-renderer',
    'fix',
    'v2-icons',
    'one-two-three-four-five-six',
  ])('accepts %s', (name) => {
    expect(checkBranchName(name)).toBeNull();
  });

  it('refuses main', () => {
    expect(checkBranchName('main')).toMatch(/main is never worked on/);
  });

  it.each(['claude/clever-gauss-ujdehx', 'claude-fix-icons', 'claude'])(
    'refuses the claude prefix in %s',
    (name) => {
      expect(checkBranchName(name)).toMatch(/no "claude" prefix/);
    },
  );

  it.each([
    'Repo-Rules',
    'feature/icons',
    'icons_renderer',
    'one-two-three-four-five-six-seven',
    'trailing-',
    '-leading',
    'double--hyphen',
    '',
  ])('refuses the badly formed name %j', (name) => {
    expect(checkBranchName(name)).toMatch(/lowercase letters and digits/);
  });
});
