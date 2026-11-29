export function retryDelayMs(
  attempt: number,
  baseMs: number,
  jitterRatio = 0.2,
  random = Math.random,
): number {
  const exponential = baseMs * 2 ** Math.max(0, attempt - 1);
  const jitter = exponential * jitterRatio * (random() * 2 - 1);
  return Math.max(0, Math.round(exponential + jitter));
}
