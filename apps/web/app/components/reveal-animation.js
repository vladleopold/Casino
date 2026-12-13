export function shouldAnimateReveal({
  aboveTheFold = false,
  prefersReducedMotion = false
} = {}) {
  return !aboveTheFold && !prefersReducedMotion;
}
