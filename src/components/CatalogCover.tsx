import { useEffect, useRef, useState } from 'react';
import { BookOpen, Feather, MoonStar, Sun, Crown, Hourglass, Castle, Compass } from 'lucide-react';
import type { CatalogItem } from '../data/utils/catalog';

const emblems = [BookOpen, Feather, MoonStar, Sun, Crown, Hourglass, Castle, Compass];

export function CatalogCover({ script, eager = false }: { script: CatalogItem; eager?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(eager);
  const [failed, setFailed] = useState(0);
  const [ready, setReady] = useState(false);
  const sources = [script.cover?.src, script.roleArt].filter((url): url is string =>
    !!url && /^\/scripts\/(covers|role-art)\/[\w-]+\.webp$/.test(url));
  const src = sources[failed];
  const preview = src && src === script.cover?.src ? script.cover.blur : undefined;
  const seed = Array.from(script.id).reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  const Icon = emblems[seed % emblems.length];

  useEffect(() => {
    if (visible || !ref.current) return;
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '180px 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div className={`catalog-art tone-${seed % 5}`} ref={ref} aria-hidden="true"
      data-cover-state={!src ? 'fallback' : ready ? 'ready' : 'loading'}>
      {!src && <div className="catalog-signet"><Icon size={40} strokeWidth={1.3} /></div>}
      {src && preview?.startsWith('data:image/webp;base64,') &&
        <img className="catalog-blur" alt="" src={preview} />}
      {src && visible && (
        <img key={src} alt="" className={`catalog-cover${src === script.roleArt ? ' is-roles' : ''}`}
          src={src} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false}
          fetchPriority={eager ? 'auto' : 'low'}
          onLoad={e => {
            const image = e.currentTarget;
            void image.decode().catch(() => {}).then(() => {
              if (image.isConnected && image.naturalWidth) setReady(true);
            });
          }}
          onError={() => { setReady(false); setFailed(value => value + 1); }} />
      )}
    </div>
  );
}
