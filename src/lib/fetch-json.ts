// Size-guarded JSON reader for upstream responses (WZLabs, Twitch): a hostile or broken upstream cannot make us buffer
// an unbounded body. Checks Content-Length first, then counts bytes while streaming.
export const MAX_UPSTREAM_BYTES = 1024 * 1024;

export class UpstreamTooLargeError extends Error {
  constructor() {
    super('upstream body too large');
  }
}

function declaredLength(r: Response): number {
  const raw = r.headers?.get?.('content-length');
  return raw ? Number(raw) : 0;
}

async function readCapped(body: ReadableStream<Uint8Array>, max: number): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => undefined);
      throw new UpstreamTooLargeError();
    }
    text += decoder.decode(value, { stream: true });
  }
  return text + decoder.decode();
}

/** Parses the response body as JSON, rejecting anything over `max` bytes. */
export async function readJsonCapped(r: Response, max: number = MAX_UPSTREAM_BYTES): Promise<unknown> {
  if (declaredLength(r) > max) throw new UpstreamTooLargeError();
  if (!r.body) return r.json();
  return JSON.parse(await readCapped(r.body, max));
}
