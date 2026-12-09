import { PLATFORM_BUCKETS, type PlatformBucket, type SessionData } from '@tabtender/core';

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown): string | null => (typeof value === 'string' ? value : null);
const isBucket = (value: unknown): value is PlatformBucket =>
  (PLATFORM_BUCKETS as readonly unknown[]).includes(value);

function repoOf(config: unknown): string | null {
  if (!isObject(config) || !Array.isArray(config.outcomes)) return null;
  for (const outcome of config.outcomes) {
    if (isObject(outcome) && isObject(outcome.git_info)) return text(outcome.git_info.repo);
  }
  return null;
}

function branchOf(metadata: unknown): string | null {
  if (!isObject(metadata) || !isObject(metadata.current_branches)) return null;
  return text(Object.values(metadata.current_branches)[0]);
}

/** Maps the session response the page itself loaded (GET /v1/code/sessions/<id>) to SessionData. */
export function readSessionData(body: unknown): SessionData | null {
  if (!isObject(body)) return null;
  const sessionId = text(body.id);
  const title = text(body.title);
  if (sessionId === null || title === null) return null;
  const worker = text(body.worker_status);

  return {
    // The response's own cse_ id. The tab URL carries a cshk_ id and the request path a session_ id;
    // step 3 links them from the page's own request (Build plan C1).
    sessionId,
    title,
    repo: repoOf(body.config),
    branch: branchOf(body.external_metadata),
    environmentId: text(body.environment_id),
    bucket: isBucket(body.status_bucket) ? body.status_bucket : null,
    workerIdle: worker === null ? null : worker === 'idle',
    // Unconfirmed until a reached usage limit is captured (fixtures/README.md).
    usageLimitReached: false,
    unread: body.unread === true,
    statusLine: text(body.status_line),
  };
}
