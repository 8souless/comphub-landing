// Server-only: read just the named variables from the Vercel environment, never the whole of process.env.
// Guarded for runtimes without a Node `process` global (edge, workers): import.meta.env is the fallback.
import type { Env } from './live';

export const TWITCH_ENV_NAMES = ['TWITCH_CLIENT_ID', 'TWITCH_CLIENT_SECRET', 'TWITCH_CHANNELS'] as const;

type EnvSource = Record<string, string | undefined>;

type ProcessScope = { process?: { env?: EnvSource } };

/**
 * The Node environment when this runtime has a `process` global, else an empty source. Read through globalThis
 * (same effect as a `typeof process !== 'undefined'` guard), so it never throws a ReferenceError.
 */
export function processEnv(scope: ProcessScope = globalThis as ProcessScope): EnvSource {
  return scope.process?.env ?? {}; // globalThis.process is simply absent on edge/worker runtimes
}

export function pickEnv(names: readonly string[] = TWITCH_ENV_NAMES): Env {
  const meta = import.meta.env as EnvSource;
  const proc = processEnv();
  return Object.fromEntries(names.map((name) => [name, proc[name] ?? meta[name]]));
}
