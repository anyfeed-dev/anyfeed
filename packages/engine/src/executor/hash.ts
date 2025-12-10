/**
 * Hash an object with sorted keys to ensure consistent ordering
 */
export function hashObject(obj: Record<string, unknown>): string {
  // Sort keys to ensure consistent ordering
  const sorted = Object.keys(obj)
    .sort()
    .reduce(
      (acc, key) => {
        acc[key] = obj[key];
        return acc;
      },
      {} as Record<string, unknown>,
    );
  const serialized = JSON.stringify(sorted);
  // Use Bun's built-in hash for fast hashing
  return Bun.hash(serialized).toString(16);
}
