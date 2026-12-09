// The one place Tabtender's repo rules are checked (see AGENTS.md, "Working rules").
// Git hooks (.githooks/) and the Claude Code hook (.claude/settings.json) both call this file.
// Each check returns null when the rule holds, or a sentence saying which rule was broken.

const MAIN = 'main';
const BRANCH_NAME = /^[a-z0-9]+(-[a-z0-9]+){0,5}$/;

export function checkBranchName(name) {
  if (name === MAIN) return 'main is never worked on directly; use a working branch.';
  if (name.startsWith('claude')) return `branch "${name}": no "claude" prefix or auto-assigned names.`;
  if (!BRANCH_NAME.test(name)) {
    return `branch "${name}": use lowercase letters and digits joined by hyphens, at most 6 words.`;
  }
  return null;
}

const COMMIT_TYPES = ['feat', 'fix', 'test', 'ci', 'docs', 'refactor', 'chore'];
const COMMIT_HEADER = new RegExp(`^(${COMMIT_TYPES.join('|')})(\\([a-z0-9-]+\\))?!?: \\S`);
const MERGE_HEADER = /^Merge /;
const AI_ATTRIBUTION = /^co-authored-by:|^claude-session:|generated with/im;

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
