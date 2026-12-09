// Public API of the Claude Code provider: one ProviderAdapter, plus its session data request check on
// its own so the page hook can bundle just that (ADR 0005's in-tab budget).
export { claudeCode } from './adapter.ts';
export { isSessionDataRequest } from './urls.ts';
