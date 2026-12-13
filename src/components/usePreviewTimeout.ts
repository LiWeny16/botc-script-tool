import { useEffect, useState } from 'react';
import { usePendingResource } from './ResourceProgress';

export function usePreviewTimeout(waiting: boolean, language: string) {
  const [timeout, setTimedOut] = useState(false);
  const [retry, setRetry] = useState(0);
  usePendingResource('a4', waiting && !timeout);
  useEffect(() => {
    setTimedOut(false);
    if (!waiting) return;
    const timer = window.setTimeout(() => setTimedOut(true), 15000);
    return () => window.clearTimeout(timer);
  }, [waiting, retry, language]);
  return { timeout, reload: (frame: HTMLIFrameElement | null) => {
    if (frame) { frame.dataset.a4Status = 'pending'; frame.setAttribute('src', frame.src); }
    setRetry(n => n + 1);
  } };
}
