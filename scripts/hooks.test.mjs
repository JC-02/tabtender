// Runs the real git hooks in a throwaway repository, so the wiring is tested, not just the rules.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const HOOKS = fileURLToPath(new URL('../.githooks', import.meta.url));

describe('git hooks', () => {
  let root;
  let repo;

  // Returns git's exit status and output instead of throwing, so refusals can be checked.
  const git = (...args) => {
    try {
      const output = execFileSync('git', args, { cwd: repo, encoding: 'utf8', stdio: 'pipe' });
      return { status: 0, output };
    } catch (error) {
      return { status: error.status, output: `${error.stdout}${error.stderr}` };
    }
  };

  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), 'repo-rules-hooks-'));
    repo = join(root, 'repo');
    execFileSync('git', ['init', '-q', '--bare', join(root, 'remote.git')]);
    execFileSync('git', ['init', '-q', '-b', 'main', repo]);
    for (const [key, value] of [
      ['user.name', 'Test'],
      ['user.email', 'test@example.com'],
      ['core.hooksPath', HOOKS],
    ]) {
      git('config', key, value);
    }
    git('remote', 'add', 'origin', join(root, 'remote.git'));
    git('commit', '-q', '--allow-empty', '--no-verify', '-m', 'chore: start');
  });

  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it('pre-commit refuses a commit on main', () => {
    const result = git('commit', '--allow-empty', '-m', 'feat: x');
    expect(result.status).not.toBe(0);
    expect(result.output).toMatch(/never commit on main/);
  });

  it('pre-push refuses a push to main', () => {
    const result = git('push', '-q', 'origin', 'main');
    expect(result.status).not.toBe(0);
    expect(result.output).toMatch(/never push to main/);
  });

  it('commit-msg refuses a non-conventional message and AI trailers', () => {
    git('switch', '-q', '-c', 'good-branch');
    expect(git('commit', '--allow-empty', '-m', 'Add stuff').output).toMatch(/Conventional/);
    const trailer = git(
      'commit',
      '--allow-empty',
      '-m',
      'feat: x',
      '-m',
      'Co-Authored-By: AI <a@b.c>',
    );
    expect(trailer.status).not.toBe(0);
    expect(trailer.output).toMatch(/no AI author/);
  });

  it('accepts a good commit and push on a well named branch', () => {
    expect(git('commit', '-q', '--allow-empty', '-m', 'feat: x')).toMatchObject({ status: 0 });
    expect(git('push', '-q', 'origin', 'good-branch')).toMatchObject({ status: 0 });
  });

  it('pre-push refuses a badly named branch', () => {
    git('switch', '-q', '-c', 'Bad_Branch');
    const result = git('push', '-q', 'origin', 'Bad_Branch');
    expect(result.status).not.toBe(0);
    expect(result.output).toMatch(/lowercase letters and digits/);
  });
});
