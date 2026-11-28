/**
 * A VOD's storyboard strip: Twitch's own hover preview of a past broadcast (GraphQL `animatedPreviewURL`), one JPEG
 * of frames stacked top to bottom (today 10 frames of 320x180, from the start to the end of the broadcast). The desk
 * monitor plays it frame by frame as a silent replay. It is a plain CDN image: no player, no login gate, no tracking.
 * Shared by the server (twitch-vods.ts) and the browser (desk-vod.ts), so both apply the same allow-list.
 */
/** CloudFront distribution ids are "d" + 12 or 13 lowercase alphanumerics (Twitch's own: d3fi1amfgojobc, dgeft87wbj63p,
 * d2nvs31859zcd8, ...). The CSP can only say *.cloudfront.net, so this narrower check is the real gate. */
const STRIP_HOST = /^d[a-z0-9]{12,13}\.cloudfront\.net$/;
const STRIP_PATH = /^\/[A-Za-z0-9_-]{1,200}\/storyboards\/\d{1,20}-strip-\d{1,3}\.jpg$/;
const MAX_URL_LENGTH = 512;

/** Frames in one strip when the image does not tell us (desk-vod.ts measures the real count on load). */
export const STRIP_FRAMES = 10;
/** Frame aspect of the storyboard (16:9). */
export const STRIP_FRAME_RATIO = 16 / 9;

/** https on Twitch's storyboard CDN (*.cloudfront.net, .../storyboards/<id>-strip-<n>.jpg), no port, no credentials,
 * no query; else null. */
export function safeStoryboard(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > MAX_URL_LENGTH) return null;
  try {
    const u = new URL(v.trim());
    const ok =
      u.protocol === 'https:' &&
      !u.port &&
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash &&
      STRIP_HOST.test(u.hostname) &&
      STRIP_PATH.test(u.pathname);
    return ok ? u.href : null;
  } catch {
    return null;
  }
}

/** Pure: frames stacked in a strip of natural size w x h (16:9 frames), at least 1; the default when unknown. */
export function stripFrames(w: number, h: number): number {
  if (!(w > 0) || !(h > 0)) return STRIP_FRAMES;
  return Math.max(1, Math.min(60, Math.round(h / (w / STRIP_FRAME_RATIO))));
}
