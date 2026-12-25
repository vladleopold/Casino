export function shouldAnimateReveal(options = {}) {
  const { aboveTheFold = false, prefersReducedMotion = false } = options;
  return !aboveTheFold && !prefersReducedMotion;
}
