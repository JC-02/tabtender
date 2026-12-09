// Reads a copy of the page's own session data responses (docs/adr/0025). It wraps whatever fetch the page
// has, its own wrapper included, and hands every caller the very promise that fetch returned: nothing is
// changed, delayed or re-sent. The first error of its own switches it off for good.

type Fetch = typeof fetch;

const urlOf = (input: RequestInfo | URL) =>
  typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

export function installTap(
  target: { fetch: Fetch },
  isMatch: (url: string) => boolean,
  deliver: (body: unknown) => void,
): void {
  const found = target.fetch;
  let on = true;
  const off = () => {
    on = false;
  };

  function read(response: Response): void {
    if (!on || !response.ok) return;
    response.clone().json().then(deliver).catch(off);
  }

  target.fetch = function tapped(this: unknown, ...args: Parameters<Fetch>) {
    const pending: Promise<Response> = Reflect.apply(found, this, args);
    if (on) {
      try {
        if (isMatch(urlOf(args[0]))) {
          pending.then(
            (response) => {
              try {
                read(response);
              } catch {
                off();
              }
            },
            () => {},
          );
        }
      } catch {
        off();
      }
    }
    return pending;
  };
}
