/**
 * Runs in the browser before the app hydrates. Tells the route progress bar
 * the moment a navigation starts, before the next page has rendered.
 */
export function onRouterTransitionStart(url: string) {
  window.dispatchEvent(
    new CustomEvent("buildwithme:navigate", { detail: url }),
  );
}
