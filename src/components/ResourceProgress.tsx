import { useEffect, useLayoutEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useTranslation } from '../utils/i18n';
import { configStore } from '../stores/ConfigStore';

type Kind = 'page' | 'script' | 'a4' | 'language' | 'images' | 'fonts';
const tasks = new Map<symbol, Kind>();
let total = 0;
let imageTotal = 0;
let changed: (() => void) | undefined;

// Track active work, never unrelated fetches (chat streams, analytics or timers).
export function beginResource(kind: Kind) {
  const token = Symbol();
  tasks.set(token, kind);
  total++;
  if (kind === 'images') imageTotal++;
  changed?.();
  return () => { if (tasks.delete(token)) changed?.(); };
}

export function usePendingResource(kind: Kind, pending: boolean) {
  useLayoutEffect(() => {
    if (pending) return beginResource(kind);
  }, [kind, pending]);
}

function observeFonts() {
  const tracked = new WeakSet<FontFace>();
  const active = new Set<() => void>();
  const scan = () => {
    document.fonts.forEach(face => {
      if (face.status !== 'loading' || tracked.has(face)) return;
      tracked.add(face);
      const finish = beginResource('fonts');
      const end = () => {
        if (!active.delete(end)) return;
        clearTimeout(timer);
        finish();
      };
      // font-display: swap keeps the editor usable. Slow faces can finish
      // in the background without holding up the whole page's progress.
      const timer = window.setTimeout(end, 1500);
      active.add(end);
      void face.loaded.then(end, end);
    });
  };
  let frame = 0;
  const locale = new MutationObserver(() => {
    active.forEach(end => end());
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(scan);
  });
  locale.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.fonts.addEventListener('loading', scan);
  scan();
  return () => {
    locale.disconnect();
    cancelAnimationFrame(frame);
    document.fonts.removeEventListener('loading', scan);
    active.forEach(end => end());
  };
}

function observeDocument() {
  const pending = new Map<HTMLImageElement, { src: string; end: () => void }>();
  const follow = (image: HTMLImageElement) => {
    const src = image.src;
    const existing = pending.get(image);
    if (existing && existing.src === src && !image.complete) return;
    existing?.end();
    if (image.complete || !src || !image.isConnected || src.startsWith('data:') ||
        (image.loading === 'lazy' && !image.closest('.catalog-art'))) return;
    const finish = beginResource('images');
    const end = () => {
      clearTimeout(timeout);
      pending.delete(image);
      finish();
    };
    // A third-party server can hold the HTTP connection indefinitely.
    const timeout = window.setTimeout(end, 15000);
    pending.set(image, { src, end });
  };
  const settle = (event: Event) => {
    if (event.target instanceof HTMLImageElement && event.target.complete) pending.get(event.target)?.end();
  };
  const observe = new MutationObserver(records => {
    let removed = false;
    for (const record of records) {
      if (record.type === 'attributes' && record.target instanceof HTMLImageElement) follow(record.target);
      if (record.removedNodes.length) removed = true;
      for (const node of record.addedNodes) {
        if (node instanceof HTMLImageElement) follow(node);
        else if (node instanceof HTMLElement) node.querySelectorAll('img').forEach(follow);
      }
    }
    if (removed) pending.forEach((task, image) => { if (!image.isConnected) task.end(); });
  });
  observe.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'srcset'] });
  document.addEventListener('load', settle, true);
  document.addEventListener('error', settle, true);
  Array.from(document.images).forEach(follow);
  const stopFonts = observeFonts();
  return () => {
    observe.disconnect();
    pending.forEach(task => task.end());
    document.removeEventListener('load', settle, true);
    document.removeEventListener('error', settle, true);
    stopFonts();
  };
}

function snapshot() {
  const active = [...new Set(tasks.values())];
  const images = [...tasks.values()].filter(kind => kind === 'images').length;
  return { active, total, done: total - tasks.size, images, imageTotal };
}

export const ResourceProgress = observer(function ResourceProgress() {
  const { t } = useTranslation();
  const [state, setState] = useState(snapshot);
  usePendingResource('language', Boolean(configStore.languageLoading));
  usePendingResource('language', Boolean(configStore.languageLoading) && !configStore.languagePartReady);
  useEffect(() => {
    let frame = 0;
    let reset = 0;
    const update = () => {
      frame = 0;
      clearTimeout(reset);
      setState(snapshot());
      if (!tasks.size) reset = window.setTimeout(() => {
        if (!tasks.size) {
          total = imageTotal = 0;
          setState(snapshot());
        }
      }, 340);
    };
    changed = () => { if (!frame) frame = requestAnimationFrame(update); };
    const stop = observeDocument();
    changed();
    return () => {
      changed = undefined;
      stop();
      cancelAnimationFrame(frame);
      clearTimeout(reset);
      total = tasks.size;
      imageTotal = [...tasks.values()].filter(kind => kind === 'images').length;
    };
  }, []);
  if (!state.total) return null;
  const details = state.active.map(kind => kind === 'images'
    ? t('site.progress.images').replace('{done}', String(state.imageTotal - state.images)).replace('{total}', String(state.imageTotal))
    : t(`site.progress.${kind}`)).join(' · ');
  const percentage = Math.floor(state.done / state.total * 100);
  return (
    <div className="resource-progress" role="progressbar" data-running={state.active.length > 0}
      aria-label={t('site.progress.title')} aria-valuetext={[details, percentage + '%'].filter(Boolean).join(' · ')}
      aria-valuenow={percentage}>
      <div style={{ transform: `scaleX(${state.done / state.total})` }} />
      {details && <span>{details} <b dir="ltr">{percentage}%</b></span>}
    </div>
  );
});
