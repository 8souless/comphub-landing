// One AbortController aborted by a timer or by an optional outer signal. Works where AbortSignal.any and
// AbortSignal.timeout do not (Safari < 17.4, Chrome < 116). Browser and server safe; no DOM beyond AbortController.

export interface TimedSignal {
  signal: AbortSignal;
  /** Clears the timer and detaches from the outer signal. Call it once the request settles. */
  dispose(): void;
}

export function timedSignal(timeoutMs: number, outer?: AbortSignal): TimedSignal {
  const ctrl = new AbortController();
  const abort = (): void => ctrl.abort();
  const timer = setTimeout(abort, timeoutMs);
  if (outer?.aborted) abort();
  else outer?.addEventListener('abort', abort, { once: true });
  return {
    signal: ctrl.signal,
    dispose(): void {
      clearTimeout(timer);
      outer?.removeEventListener('abort', abort);
    },
  };
}
