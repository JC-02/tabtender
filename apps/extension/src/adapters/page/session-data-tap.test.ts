import { describe, expect, it, vi } from 'vitest';
import { installTap } from './session-data-tap.ts';

const SESSION = 'https://claude.ai/v1/code/sessions/session_1?omit_bound_device=true';
const isMatch = (url: string) => new URL(url, 'https://claude.ai').pathname.startsWith('/v1/');
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function setup(
  respond: (input: RequestInfo | URL) => Promise<Response> = async () => json({ id: 1 }),
) {
  const original = vi.fn(respond);
  const target = { fetch: original as unknown as typeof fetch };
  const deliver = vi.fn();
  installTap(target, isMatch, deliver);
  return { target, original, deliver };
}

describe('installTap', () => {
  it('hands the page the very promise its fetch returned, for every request', async () => {
    const pending = Promise.resolve(json({ id: 1 }));
    const { target } = setup(() => pending);
    expect(target.fetch(SESSION)).toBe(pending);
    expect(target.fetch('https://claude.ai/other')).toBe(pending);
  });

  it('calls the fetch it found once, with the same arguments and receiver: nothing re-sent or changed', () => {
    const { target, original } = setup();
    const init = { method: 'GET', headers: { 'x-app': '1' } };
    const receiver = { fetch: target.fetch };
    receiver.fetch(SESSION, init);
    expect(original).toHaveBeenCalledTimes(1);
    expect(original).toHaveBeenCalledWith(SESSION, init);
    expect(original.mock.contexts[0]).toBe(receiver);
  });

  it('delivers a copy of a session response and leaves the body for the page', async () => {
    const { target, deliver } = setup();
    const response = await target.fetch(SESSION);
    await settle();
    expect(deliver).toHaveBeenCalledWith({ id: 1 }, SESSION);
    expect(await response.json()).toEqual({ id: 1 });
  });

  it.each([
    ['a URL object', new URL(SESSION)],
    ['a Request', new Request(SESSION)],
    ['a relative path', '/v1/code/sessions/session_1'],
  ])('recognises the request given as %s', async (_name, input) => {
    const { target, deliver } = setup();
    await target.fetch(input);
    await settle();
    expect(deliver).toHaveBeenCalledTimes(1);
  });

  it('leaves other requests alone', async () => {
    const response = json({ id: 1 });
    const clone = vi.spyOn(response, 'clone');
    const { target, deliver } = setup(async () => response);
    await target.fetch('https://claude.ai/api/other');
    await settle();
    expect(clone).not.toHaveBeenCalled();
    expect(deliver).not.toHaveBeenCalled();
  });

  it('skips an error response without switching off', async () => {
    let status = 500;
    const { target, deliver } = setup(async () => json({ error: 'x' }, status));
    await target.fetch(SESSION);
    await settle();
    expect(deliver).not.toHaveBeenCalled();
    status = 200;
    await target.fetch(SESSION);
    await settle();
    expect(deliver).toHaveBeenCalledWith({ error: 'x' }, SESSION);
  });

  it("passes the page's own failures through untouched and stays on", async () => {
    let fail = true;
    const failure = new TypeError('offline');
    const { target, deliver } = setup(async () => {
      if (fail) throw failure;
      return json({ id: 2 });
    });
    await expect(target.fetch(SESSION)).rejects.toBe(failure);
    fail = false;
    await target.fetch(SESSION);
    await settle();
    expect(deliver).toHaveBeenCalledWith({ id: 2 }, SESSION);
  });

  it('works alongside a wrapper the page installed first', async () => {
    const pageWrapper = vi.fn(async (_input: RequestInfo | URL) => json({ id: 3 }));
    const target = { fetch: pageWrapper as unknown as typeof fetch };
    const deliver = vi.fn();
    installTap(target, isMatch, deliver);
    await target.fetch(SESSION);
    await settle();
    expect(pageWrapper).toHaveBeenCalledTimes(1);
    expect(deliver).toHaveBeenCalledWith({ id: 3 }, SESSION);
  });

  describe('switches itself off quietly on any error of its own', () => {
    it('when a body is not JSON', async () => {
      let body = 'not json';
      const { target, deliver } = setup(async () => new Response(body));
      const response = await target.fetch(SESSION);
      await settle();
      expect(await response.text()).toBe('not json');
      body = '{"id":4}';
      await target.fetch(SESSION);
      await settle();
      expect(deliver).not.toHaveBeenCalled();
    });

    it('when the body was already taken', async () => {
      const { target, original, deliver } = setup(async () => {
        const response = json({ id: 5 });
        await response.text();
        return response;
      });
      await target.fetch(SESSION);
      await settle();
      original.mockImplementation(async () => json({ id: 6 }));
      await target.fetch(SESSION);
      await settle();
      expect(deliver).not.toHaveBeenCalled();
    });

    it('reads no response that arrives after it switched off', async () => {
      let release: (response: Response) => void = () => {};
      const late = new Promise<Response>((resolve) => {
        release = resolve;
      });
      const { target, original, deliver } = setup(async () => new Response('not json'));
      target.fetch(SESSION);
      original.mockImplementation(() => late);
      target.fetch(SESSION);
      await settle();
      await settle();
      const response = json({ id: 8 });
      const clone = vi.spyOn(response, 'clone');
      release(response);
      await settle();
      expect(clone).not.toHaveBeenCalled();
      expect(deliver).not.toHaveBeenCalled();
    });

    it('when matching a URL throws', async () => {
      const original = vi.fn(async () => json({ id: 7 }));
      const target = { fetch: original as unknown as typeof fetch };
      const deliver = vi.fn();
      const match = vi.fn(() => {
        throw new Error('bad');
      });
      installTap(target, match, deliver);
      await expect(target.fetch(SESSION)).resolves.toBeInstanceOf(Response);
      await target.fetch(SESSION);
      expect(match).toHaveBeenCalledTimes(1);
      expect(original).toHaveBeenCalledTimes(2);
    });

    it('when delivering throws', async () => {
      const { target, deliver } = setup();
      deliver.mockImplementation(() => {
        throw new Error('gone');
      });
      await target.fetch(SESSION);
      await settle();
      await target.fetch(SESSION);
      await settle();
      expect(deliver).toHaveBeenCalledTimes(1);
    });
  });
});
