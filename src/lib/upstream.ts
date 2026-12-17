/**
 * How long a page waits on a government data service (NWS, gridMET, USGS)
 * before it renders without it. Measured December 15, 2026, a cold request
 * took 4.5 to 10.4 seconds per service; 15 seconds leaves room for a slow day
 * while keeping a hung service from holding the live conditions open.
 */
export const UPSTREAM_TIMEOUT_MS = 15_000;

/**
 * Run one answer's worth of requests under a single time limit. Every fetch
 * and body read inside `run` should take the signal, so the limit covers the
 * whole answer (NWS needs two requests in a row). A timeout comes back as a
 * plain message, because these messages are shown under "Some sources were
 * unavailable".
 */
export async function withUpstreamTimeout<T>(run: (signal: AbortSignal) => Promise<T>, ms: number = UPSTREAM_TIMEOUT_MS): Promise<T> {
  try {
    return await run(AbortSignal.timeout(ms));
  } catch (e) {
    const name = (e as { name?: unknown } | null)?.name;
    if (name === "TimeoutError" || name === "AbortError") throw new Error(`no answer within ${ms / 1000} seconds`);
    throw e;
  }
}
