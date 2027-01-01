export const INSPECTOR_INTERACTIVE_SELECTOR = "a, button, input, select, textarea, summary, [role='button'], [contenteditable='true']";

export function isInspectorInteractiveTarget(target) {
  return Boolean(target?.closest?.(INSPECTOR_INTERACTIVE_SELECTOR));
}

export function shouldRenderDomInspector(environment) {
  return environment !== "production";
}
