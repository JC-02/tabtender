import { describe, expect, it } from 'vitest';
import {
  checkBranchName,
  checkCommitBranch,
  checkCommitMessage,
  checkPushRefs,
} from './repo-rules.mjs';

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

describe('checkCommitMessage', () => {
  it.each([
    'feat: show the session title in the tab',
    'fix(core): keep Done lit until viewed',
    'refactor!: rename the provider port',
    'test: cover two windows',
    'ci: run repo-rules on pull requests',
    'docs: add the first decision record',
    'chore: bump vitest',
    "Merge branch 'main' into repo-rules-and-guards",
    '# Please enter the commit message\nchore: tidy\n\nBody text.\n# comment line',
  ])('accepts %j', (message) => {
    expect(checkCommitMessage(message)).toBeNull();
  });

  it.each([
    'Add the favicon renderer',
    'feature: add icons',
    'feat:missing space',
    'feat(Core): uppercase scope',
    'feat: ',
    '',
    '# only a comment',
  ])('refuses the header of %j', (message) => {
    expect(checkCommitMessage(message)).toMatch(/Conventional Commits/);
  });

  it.each([
    'feat: x\n\nCo-Authored-By: Claude <noreply@anthropic.com>',
    'feat: x\n\nco-authored-by: Someone <a@b.c>',
    'fix: x\n\nClaude-Session: https://claude.ai/code/abc',
    'docs: x\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)',
  ])('refuses AI attribution in %j', (message) => {
    expect(checkCommitMessage(message)).toMatch(/no AI author, co-author or trailer/);
  });
});

describe('checkCommitBranch', () => {
  it('refuses commits on main', () => {
    expect(checkCommitBranch('main')).toMatch(/never commit on main/);
  });

  it.each(['repo-rules-and-guards', ''])('allows commits on %j', (branch) => {
    expect(checkCommitBranch(branch)).toBeNull();
  });
});

describe('checkPushRefs', () => {
  const sha = 'a'.repeat(40);
  const zero = '0'.repeat(40);
  const line = (remoteRef, localSha = sha) => `refs/heads/x ${localSha} ${remoteRef} ${zero}`;

  it('allows a push of a well named branch', () => {
    expect(checkPushRefs(`${line('refs/heads/repo-rules-and-guards')}\n`)).toBeNull();
  });

  it('allows an empty push and tags', () => {
    expect(checkPushRefs('')).toBeNull();
    expect(checkPushRefs(line('refs/tags/v0.1.0'))).toBeNull();
  });

  it('refuses a push to main, even among other refs', () => {
    const input = [line('refs/heads/good-branch'), line('refs/heads/main')].join('\n');
    expect(checkPushRefs(input)).toMatch(/never push to main/);
  });

  it('refuses deleting main', () => {
    expect(checkPushRefs(line('refs/heads/main', zero))).toMatch(/never push to main/);
  });

  it.each(['refs/heads/claude/clever-gauss-ujdehx', 'refs/heads/Bad_Name'])(
    'refuses a push of the badly named %s',
    (ref) => {
      expect(checkPushRefs(line(ref))).toMatch(/^branch "/);
    },
  );
});
