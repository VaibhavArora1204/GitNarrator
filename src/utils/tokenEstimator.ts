/**
 * Rough token estimator — avoids unnecessary API calls when input is too large.
 * Uses the ~4 chars per token heuristic for English text.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function isWithinLimit(text: string, limit: number = 100000): boolean {
  return estimateTokens(text) <= limit;
}
