import { describe, expect, it } from 'vitest';
import { claudeCode, isSessionDataRequest } from './index.ts';

describe('the package entry', () => {
  // The page hook bundles only this check, so it stays small (ADR 0005's in-tab budget).
  it('exports the session data request check on its own, the same one the adapter uses', () => {
    expect(isSessionDataRequest).toBe(claudeCode.isSessionDataRequest);
  });
});
