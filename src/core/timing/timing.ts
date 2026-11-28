// Measured run time (SPRINT3 task 5). A fact about this run on this device, never a claim of time saved.

/** Runs fn and returns its result with the elapsed milliseconds from the given clock. */
export function timed<T>(
  fn: () => T,
  now: () => number = () => performance.now(),
): {
  result: T
  ms: number
} {
  const start = now()
  const result = fn()
  return { result, ms: Math.max(0, now() - start) }
}

/** Seconds with one decimal; "0.1" is the smallest value shown so a fast run never reads as 0. */
export function seconds(ms: number): string {
  return Math.max(0.1, Math.round(ms / 100) / 10).toFixed(1)
}
