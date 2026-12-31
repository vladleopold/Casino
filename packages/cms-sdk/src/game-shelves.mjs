/** Keep built-in game shelves visible when Directus returns empty arrays. */
export function withGameFallback(value, fallback) {
  return Array.isArray(value) && value.length > 0 ? value : fallback;
}
