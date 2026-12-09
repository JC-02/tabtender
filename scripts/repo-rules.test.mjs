import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  checkBranchName,
  checkCommitBranch,
  checkCommitMessage,
  checkPushRefs,
  checkToolUse,
  defaultIo,
  main,
  STDIN,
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
    'docs: explain code generated with WXT',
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
    'docs: x\n\nGenerated with Claude Code',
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

describe('checkToolUse', () => {
  const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });
  const onMain = (command) => checkToolUse(bash(command), 'main');
  const onBranch = (command) => checkToolUse(bash(command), 'repo-rules-and-guards');

  it.each([
    'git status',
    'git commit -m "feat: x"',
    'git merge --no-edit origin/main',
    'git push -u origin repo-rules-and-guards',
    'git push',
    'git push origin HEAD',
    'git',
    'ls && echo main',
    'gh pr view 3',
    'gh pr list',
    'gh api repos/o/r/pulls',
    "gh api 'repos/o/r/pulls?state=open'",
    'gh api repos/o/r/pulls/3/comments -f body=x',
    'gh api repos/o/r/pulls/3/ccr/ready_for_review -X POST',
    'gh api repos/o/r/pulls/3 -X PATCH -f title=x',
    'gh api repos/o/r/issues -f title=x',
    'gh api repos/o/r/pulls -X',
  ])('allows %j on a working branch', (command) => {
    expect(onBranch(command)).toBeNull();
  });

  it.each([
    'git commit -m "feat: x"',
    'git -C . commit -m x',
    'git -c core.editor=true --no-pager merge feature',
    'GIT_EDITOR=true git merge feature',
    'git push',
    'git push origin HEAD',
    'git status; git commit -am x',
  ])('refuses %j on main', (command) => {
    expect(onMain(command)).toMatch(/never commit, push or merge on main/);
  });

  it.each([
    'git push origin main',
    'git push origin HEAD:main',
    'git push origin +main',
    'git push --force origin x:refs/heads/main',
    'git push origin :main',
    'cd app && git push origin main',
    'npm test || git push origin main',
  ])('refuses %j from any branch', (command) => {
    expect(onBranch(command)).toMatch(/never commit, push or merge on main/);
  });

  it.each([
    'gh pr create --fill',
    'gh pr merge 3 --squash',
    'gh pr close 3',
    'gh pr reopen 3',
    'gh api repos/o/r/pulls -f title=x -f head=a -f base=main',
    "gh api -X POST 'repos/o/r/pulls' --input body.json",
    'gh api --method post repos/o/r/pulls',
    'gh api -X PUT repos/o/r/pulls/3/merge',
    'gh api repos/o/r/pulls/3/ccr/auto_merge -X PUT -f merge_method=squash',
    'gh api -X PATCH repos/o/r/pulls/3 -f state=closed',
  ])('refuses the PR action %j', (command) => {
    expect(onBranch(command)).toMatch(/agents never open, merge or close PRs/);
  });

  it.each([
    ['mcp__github__create_pull_request', {}],
    ['mcp__plugin_engineering_github__merge_pull_request', { pullNumber: 3 }],
    ['mcp__github__update_pull_request', { pullNumber: 3, state: 'closed' }],
  ])('refuses the GitHub tool %s', (tool_name, tool_input) => {
    expect(checkToolUse({ tool_name, tool_input }, 'repo-rules-and-guards')).toMatch(
      /agents never open, merge or close PRs/,
    );
  });

  it.each([
    ['mcp__github__update_pull_request', { pullNumber: 3, title: 'x' }],
    ['mcp__github__get_pull_request', { pullNumber: 3 }],
    ['Read', undefined],
    ['Bash', {}],
  ])('allows the tool %s with %j', (tool_name, tool_input) => {
    expect(checkToolUse({ tool_name, tool_input }, 'main')).toBeNull();
  });
});

describe('main', () => {
  const fakeIo = ({ files = {}, branch = 'repo-rules-and-guards' } = {}) => {
    const io = {
      errors: '',
      read: (source) => files[source],
      currentBranch: vi.fn(() => branch),
      stderr: (text) => {
        io.errors += text;
      },
    };
    return io;
  };

  it('pre-commit refuses main and allows a working branch', () => {
    const io = fakeIo({ branch: 'main' });
    expect(main(['pre-commit'], io)).toBe(1);
    expect(io.errors).toMatch(/^repo-rules: never commit on main/);
    expect(main(['pre-commit'], fakeIo())).toBe(0);
  });

  it('commit-msg reads the message file git passes', () => {
    const io = fakeIo({ files: { MSG: 'Co-Authored-By: x' } });
    expect(main(['commit-msg', 'MSG'], io)).toBe(1);
    expect(main(['commit-msg', 'MSG'], fakeIo({ files: { MSG: 'test: x' } }))).toBe(0);
  });

  it('pre-push reads refs from stdin', () => {
    const refs = `refs/heads/main ${'a'.repeat(40)} refs/heads/main ${'0'.repeat(40)}`;
    expect(main(['pre-push'], fakeIo({ files: { [STDIN]: refs } }))).toBe(1);
    expect(main(['pre-push'], fakeIo({ files: { [STDIN]: '' } }))).toBe(0);
  });

  it('claude-hook blocks with exit code 2, using the branch of the call\'s cwd', () => {
    const call = { tool_name: 'Bash', tool_input: { command: 'git push' }, cwd: '/repo' };
    const io = fakeIo({ files: { [STDIN]: JSON.stringify(call) }, branch: 'main' });
    expect(main(['claude-hook'], io)).toBe(2);
    expect(io.currentBranch).toHaveBeenCalledWith('/repo');
    expect(io.errors).toMatch(/never commit, push or merge on main/);
    expect(main(['claude-hook'], fakeIo({ files: { [STDIN]: JSON.stringify(call) } }))).toBe(0);
  });

  it.each([[[]], [['toString']], [['pre-receive']]])('prints usage for %j', (args) => {
    const io = fakeIo();
    expect(main(args, io)).toBe(1);
    expect(io.errors).toMatch(/^usage: /);
  });
});

const git = (cwd, ...args) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

describe('defaultIo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'repo-rules-io-'));
  afterEach(() => vi.restoreAllMocks());

  it('reads files', () => {
    writeFileSync(join(dir, 'MSG'), 'feat: x');
    expect(defaultIo.read(join(dir, 'MSG'))).toBe('feat: x');
  });

  it('gives the current branch, or an empty string outside a branch', () => {
    expect(defaultIo.currentBranch(dir)).toBe('');
    git(dir, 'init', '-q', '-b', 'some-branch');
    expect(defaultIo.currentBranch(dir)).toBe('some-branch');
    rmSync(dir, { recursive: true, force: true });
  });

  it('writes to stderr', () => {
    const write = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    defaultIo.stderr('x');
    expect(write).toHaveBeenCalledWith('x');
  });
});

describe('running the script directly', () => {
  it('runs main with the process arguments and sets the exit code', async () => {
    const argv = process.argv;
    const write = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    process.argv = [argv[0], fileURLToPath(new URL('./repo-rules.mjs', import.meta.url))];
    vi.resetModules();
    try {
      await import('./repo-rules.mjs');
      expect(process.exitCode).toBe(1);
      expect(write).toHaveBeenCalledWith(expect.stringMatching(/^usage: /));
    } finally {
      process.argv = argv;
      process.exitCode = 0;
      write.mockRestore();
    }
  });
});
