/**
 * Hear when the page is about to go: the tab is closed or reloaded, or put
 * out of sight, which on a phone may be the last thing the page is told.
 * Returns a function that stops listening.
 */
export function onPageLeave(handler: () => void): () => void {
  const hidden = (): void => {
    if (document.hidden) handler();
  };
  window.addEventListener('pagehide', handler);
  document.addEventListener('visibilitychange', hidden);
  return () => {
    window.removeEventListener('pagehide', handler);
    document.removeEventListener('visibilitychange', hidden);
  };
}
