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
