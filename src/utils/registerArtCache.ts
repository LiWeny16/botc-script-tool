declare const __ART_CACHE_VERSION__: string;

/** The early registration runs in parallel with the bundle. Backfill only
 * requests that started before the first controller claimed this document. */
export function registerArtCache() {
  if (!window.isSecureContext || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  const expected = new URL('/art-cache-sw.js?v=' + __ART_CACHE_VERSION__, location.origin).href;
  const send = (entries: PerformanceEntry[]) => {
    if (sw.controller?.scriptURL !== expected) return;
    const paths = entries.flatMap(entry => {
      const resource = entry as PerformanceResourceTiming;
      if (resource.workerStart || !resource.name.startsWith(location.origin + '/')) return [];
      const url = new URL(resource.name);
      return !url.search && /^\/(?:imgs|font|scripts\/(?:covers|role-art))\//.test(url.pathname) ? [url.pathname] : [];
    });
    if (paths.length) sw.controller.postMessage({ type: 'botc-cache-used', paths });
  };
  function controlled() {
    if (sw.controller?.scriptURL !== expected) return;
    sw.removeEventListener('controllerchange', controlled);
    send(performance.getEntriesByType('resource'));
    if (typeof PerformanceObserver === 'undefined') return;
    const observer = new PerformanceObserver(list => send(list.getEntries()));
    observer.observe({ entryTypes: ['resource'] });
    window.setTimeout(() => observer.disconnect(), 15000);
  }
  sw.addEventListener('controllerchange', controlled);
  controlled();
}
