// The one place Tabtender's repo rules are checked (see AGENTS.md, "Working rules").
// Git hooks (.githooks/) and the Claude Code hook (.claude/settings.json) both call this file.
// Each check returns null when the rule holds, or a sentence saying which rule was broken.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MAIN = 'main';
const BRANCH_NAME = /^[a-z0-9]+(-[a-z0-9]+){0,5}$/;

export function checkBranchName(name) {
  if (name === MAIN) return 'main is never worked on directly; use a working branch.';
  if (name.startsWith('claude'))
    return `branch "${name}": no "claude" prefix or auto-assigned names.`;
  if (!BRANCH_NAME.test(name)) {
    return `branch "${name}": use lowercase letters and digits joined by hyphens, at most 6 words.`;
  }
  return null;
}

const COMMIT_TYPES = ['feat', 'fix', 'test', 'ci', 'docs', 'refactor', 'chore'];
const COMMIT_HEADER = new RegExp(`^(${COMMIT_TYPES.join('|')})(\\([a-z0-9-]+\\))?!?: \\S`);
const MERGE_HEADER = /^Merge /;
const AI_ATTRIBUTION = /^co-authored-by:|^claude-session:|^\W*generated with/im;

export function checkCommitMessage(message) {
  const lines = message.split('\n').filter((line) => !line.startsWith('#'));
  const header = lines.find((line) => line.trim() !== '') ?? '';
  if (!COMMIT_HEADER.test(header) && !MERGE_HEADER.test(header)) {
    return `commit header "${header}": use Conventional Commits (${COMMIT_TYPES.map((type) => `${type}:`).join(' ')}).`;
  }
  if (AI_ATTRIBUTION.test(lines.join('\n'))) {
    return 'no AI author, co-author or trailer (Co-Authored-By, Claude-Session, "Generated with").';
  }
  return null;
}

export function checkCommitBranch(branch) {
  return branch === MAIN ? 'never commit on main; switch to a working branch.' : null;
}

const BRANCH_REF = 'refs/heads/';

// Git's pre-push hook gets one line per ref: <local ref> <local sha> <remote ref> <remote sha>.
export function checkPushRefs(input) {
  for (const line of input.split('\n')) {
    const remoteRef = line.split(' ')[2] ?? '';
    if (!remoteRef.startsWith(BRANCH_REF)) continue;
    const branch = remoteRef.slice(BRANCH_REF.length);
    if (branch === MAIN) return 'never push to main; push a working branch and open a PR.';
    const problem = checkBranchName(branch);
    if (problem) return problem;
  }
  return null;
}

// Claude Code's PreToolUse hook: refuse tool calls that break the branch or PR rules.
// Shell parsing is deliberately simple; the git hooks above stay the backstop for commits and pushes.

const MAIN_REFUSAL = 'never commit, push or merge on main; use a working branch.';
const PR_REFUSAL =
  'agents never open, merge or close PRs; give the user the branch link and a PR description draft.';
const MCP_PR_TOOL = /^mcp__.*github.*__(create|merge)_pull_request$/;
const MCP_PR_UPDATE = /^mcp__.*github.*__update_pull_request$/;

export function checkToolUse({ tool_name: tool, tool_input: input = {} }, branch) {
  if (tool === 'Bash') return checkShellCommand(input.command ?? '', branch);
  if (MCP_PR_TOOL.test(tool) || (MCP_PR_UPDATE.test(tool) && 'state' in input)) return PR_REFUSAL;
  return null;
}

const COMMAND_SEPARATOR = /&&|\|\||[;|\n]/;
const ENV_ASSIGNMENT = /^\w+=/;

function checkShellCommand(command, branch) {
  for (const segment of command.split(COMMAND_SEPARATOR)) {
    const args = segment
      .trim()
      .split(/\s+/)
      .map((word) => word.replace(/^['"]|['"]$/g, ''));
    while (ENV_ASSIGNMENT.test(args[0])) args.shift();
    const [program, ...rest] = args;
    const problem =
      program === 'git' ? checkGit(rest, branch) : program === 'gh' ? checkGh(rest) : null;
    if (problem) return problem;
  }
  return null;
}

const GIT_OPTIONS_WITH_VALUE = new Set(['-C', '-c']);

function checkGit(args, branch) {
  let i = 0;
  while (args[i]?.startsWith('-')) i += GIT_OPTIONS_WITH_VALUE.has(args[i]) ? 2 : 1;
  const [subcommand, ...rest] = args.slice(i);
  if ((subcommand === 'commit' || subcommand === 'merge') && branch === MAIN) return MAIN_REFUSAL;
  if (subcommand === 'push') return checkGitPush(rest, branch);
  return null;
}

function checkGitPush(args, branch) {
  const [, ...refspecs] = args.filter((arg) => !arg.startsWith('-'));
  const targets = refspecs.length > 0 ? refspecs.map(pushTarget) : ['HEAD'];
  const pushesMain = targets.some(
    (target) => target === MAIN || (target === 'HEAD' && branch === MAIN),
  );
  return pushesMain ? MAIN_REFUSAL : null;
}

function pushTarget(refspec) {
  return refspec
    .split(':')
    .pop()
    .replace(/^\+/, '')
    .replace(/^refs\/heads\//, '');
}

const PR_ACTIONS = new Set(['create', 'merge', 'close', 'reopen']);

function checkGh([group, action, ...rest]) {
  if (group === 'pr' && PR_ACTIONS.has(action)) return PR_REFUSAL;
  if (group === 'api' && changesPullRequest([action, ...rest])) return PR_REFUSAL;
  return null;
}

const FIELD_FLAGS = new Set(['-f', '-F', '--field', '--raw-field', '--input']);

function changesPullRequest(args) {
  const path = args.find((arg) => /\/pulls\b/.test(arg)) ?? '';
  if (/\/pulls\/?$/.test(path)) return apiMethod(args) === 'POST';
  if (/\/pulls\/\d+\/(merge|ccr\/auto_merge)$/.test(path)) return true;
  if (/\/pulls\/\d+$/.test(path)) return args.some((arg) => arg.startsWith('state='));
  return false;
}

// gh api sends GET unless a method is given, or POST when it has fields.
function apiMethod(args) {
  const flag = args.findIndex((arg) => arg === '-X' || arg === '--method');
  if (flag >= 0) return String(args[flag + 1]).toUpperCase();
  return args.some((arg) => FIELD_FLAGS.has(arg)) ? 'POST' : 'GET';
}

// Entry point: node scripts/repo-rules.mjs <command> [file]

export const STDIN = 0;
const USAGE = 'usage: repo-rules.mjs <pre-commit | commit-msg <file> | pre-push | claude-hook>\n';

const COMMANDS = {
  'pre-commit': (io) => checkCommitBranch(io.currentBranch()),
  'commit-msg': (io, file) => checkCommitMessage(io.read(file)),
  'pre-push': (io) => checkPushRefs(io.read(STDIN)),
  'claude-hook': (io) => {
    const call = JSON.parse(io.read(STDIN));
    return checkToolUse(call, io.currentBranch(call.cwd));
  },
};

// Claude Code blocks a tool call, and shows Claude the reason, only on exit code 2.
const CLAUDE_BLOCK = 2;

export function main([command, ...args], io) {
  if (!Object.hasOwn(COMMANDS, command ?? '')) {
    io.stderr(USAGE);
    return 1;
  }
  const problem = COMMANDS[command](io, ...args);
  if (!problem) return 0;
  io.stderr(`repo-rules: ${problem}\n`);
  return command === 'claude-hook' ? CLAUDE_BLOCK : 1;
}

export const defaultIo = {
  read: (source) => readFileSync(source, 'utf8'),
  currentBranch: (cwd) => {
    try {
      const options = { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] };
      return execFileSync('git', ['symbolic-ref', '--short', '-q', 'HEAD'], options).trim();
    } catch {
      return '';
    }
  },
  stderr: (text) => process.stderr.write(text),
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2), defaultIo);
}
