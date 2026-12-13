import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { runInAction } from 'mobx';
import type { Script } from './types';
import type { AppConfig } from './stores/ConfigStore';
import type { UIConfig } from './stores/UIConfigStore';
import { configStore } from './stores/ConfigStore';
import { scriptStore } from './stores/ScriptStore';
import { uiConfigStore } from './stores/UIConfigStore';
import { I18nProvider } from './utils/i18n';
import { DEFAULT_LANGUAGE, isAdditionalLanguage } from './utils/languages';
import { appTheme } from './theme/appTheme';
import ScriptRenderer from './components/ScriptRenderer';
import './index.css';
import { FullResolutionArt } from './utils/displayArt';
import { a4PageRoots } from './utils/a4Layout';

interface ExportSnapshot { script: Script; uiConfig: UIConfig; appConfig: AppConfig }

function nextFrame() { return new Promise<void>(resolve => requestAnimationFrame(() => resolve())); }

export function ExportRenderHost() {
  const [render, setRender] = useState<{ script: Script; requestId?: number } | null>(null);
  useEffect(() => {
    let active = true;
    let latest = 0;
    const receive = (event: MessageEvent<{ type: string; snapshot?: ExportSnapshot; requestId?: number }>) => {
      if (event.source !== window.parent || event.origin !== location.origin || event.data?.type !== 'botc-export-snapshot' || !event.data.snapshot) return;
      const snapshot = event.data.snapshot;
      const request = ++latest;
      const requestId = event.data.requestId;
      const apply = (fallback = false) => {
        if (!active || request !== latest) return;
        runInAction(() => {
          uiConfigStore.config = snapshot.uiConfig;
          configStore.config = fallback ? { ...snapshot.appConfig, language: DEFAULT_LANGUAGE } : snapshot.appConfig;
          scriptStore.script = snapshot.script;
        });
        uiConfigStore.loadCustomFonts();
        setRender({ script: snapshot.script, requestId });
      };
      if (!isAdditionalLanguage(snapshot.appConfig.language)) {
        apply();
      } else {
        void Promise.all([
          import('./data/gameLocale').then(({ preloadGameLocale }) => preloadGameLocale(snapshot.appConfig.language)),
          import('./utils/i18n/index').then(({ preloadUiLocale }) => preloadUiLocale(snapshot.appConfig.language)),
        ])
          .then(() => apply())
          .catch(error => {
            console.error('Failed to load export language data:', error);
            apply(true);
          });
      }
    };
    window.addEventListener('message', receive);
    window.parent.postMessage({ type: 'botc-export-ready' }, location.origin);
    return () => { active = false; window.removeEventListener('message', receive); };
  }, []);

  useEffect(() => {
    if (!render) return;
    let cancelled = false;
    const live = render.requestId !== undefined;
    const report = () => {
      if (!cancelled) window.parent.postMessage({ type: 'botc-export-rendered', requestId: render.requestId }, location.origin);
    };
    let frame = 0;
    const refresh = () => {
      if (cancelled || frame) return;
      frame = requestAnimationFrame(() => { frame = 0; report(); });
    };
    const resize = live ? new ResizeObserver(refresh) : null;
    void (async () => {
      // The live preview can show the layout immediately while images load.
      await nextFrame(); await nextFrame();
      if (cancelled) return;
      window.parent.postMessage({ type: 'botc-export-layout', requestId: render.requestId }, location.origin);
      // The preview reuses its document, so fonts.ready includes earlier languages.
      // Only a dedicated export frame needs to block on final typography.
      if (!live) await document.fonts.ready;
      // Wait for image dimensions and React's fallback images before measuring.
      if (cancelled) return;
      const images = Array.from(document.images);
      // Only images with unknown dimensions can change a live layout.
      // Actual export waits for a full decode of original-resolution images.
      const required = live ? images.filter(image => !image.complete && (!image.width || !image.height)) : images;
      let timer = 0;
      await Promise.race([
        Promise.all(required.map(image => image.decode().catch(() => undefined))),
        new Promise<void>(resolve => { timer = window.setTimeout(resolve, live ? 3200 : 12000); }),
      ]);
      window.clearTimeout(timer);
      await nextFrame(); await nextFrame(); await nextFrame();
      if (cancelled) return;
      report();
      if (resize) {
        a4PageRoots(document).forEach(page => resize.observe(page));
        document.fonts.addEventListener('loadingdone', refresh);
        document.fonts.addEventListener('loadingerror', refresh);
      }
    })();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      resize?.disconnect();
      document.fonts.removeEventListener('loadingdone', refresh);
      document.fonts.removeEventListener('loadingerror', refresh);
    };
  }, [render]);

  return <ThemeProvider theme={appTheme}><CssBaseline /><I18nProvider>
    {render && <FullResolutionArt.Provider value={render.requestId === undefined}>
      <ScriptRenderer script={render.script} theme={appTheme} readOnly exportMode />
    </FullResolutionArt.Provider>}
  </I18nProvider></ThemeProvider>;
}

createRoot(document.getElementById('root')!).render(<ExportRenderHost />);
