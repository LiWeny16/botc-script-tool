/**
 * BOTC Script Tool — Free Blood on the Clocktower layout beautifier & custom script generator.
 * AGPL-3.0 | github.com/LiWeny16/botc-script-tool | botc.letshare.fun
 */
import { lazy, StrictMode, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Routes, Route } from 'react-router-dom'
import './index.css'
import './print.css'
import App from './App.tsx'
import { I18nProvider, useTranslation } from './utils/i18n.tsx'
import { registerArtCache } from './utils/registerArtCache.ts'
import { initWebVitals } from './utils/analytics.ts'
import { configStore } from './stores/ConfigStore.ts'
import { siteText } from './utils/siteText.ts'
import { ResourceProgress, usePendingResource } from './components/ResourceProgress'
import { SiteUpdate } from './components/SiteUpdate'

const ScriptRepository = lazy(() => import('./pages/ScriptRepository.tsx'))
const ScriptPreview = lazy(() => import('./pages/ScriptPreview.tsx'))
const Changelog = lazy(() => import('./pages/Changelog.tsx'))
const AllCharacters = lazy(() => import('./pages/AllCharacters.tsx'))
const ImageGen = lazy(() => import('./pages/ImageGen.tsx'))

function RouteLoading() {
  usePendingResource('page', true)
  const { t } = useTranslation()
  return <div role="status" className="route-loading">{t('common.loading')}</div>
}

// Inside Suspense so a direct link keeps the same startup screen until the
// requested route has committed. Only opacity changes, never the viewport.
function DismissStartup() {
  useEffect(() => {
    const screen = document.querySelector<HTMLElement>('.app-startup')
    if (!screen || screen.inert) return
    screen.inert = true
    if (!screen.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      screen.remove()
      return
    }
    const exit = screen.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 260, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' },
    )
    exit.onfinish = exit.oncancel = () => screen.remove()
  }, [])
  return null
}

registerArtCache()
initWebVitals()

// ── Global crash prevention (white-screen defense) ───────────────────────
// These run OUTSIDE React — they catch anything the ErrorBoundary can't:
// unhandled promise rejections, event handler crashes, third-party lib crashes.

const CRASH_STYLE = `
  #crash-recovery-overlay {
    position:fixed;inset:0;z-index:99999;
    display:flex;flex-direction:column;align-items:center;justify-content:center;
    background:#1a1a2e;color:#eee;font-family:system-ui,sans-serif;padding:2rem;
  }
  #crash-recovery-overlay h2 { color:#e74c3c;margin-bottom:1rem; }
  #crash-recovery-overlay pre {
    max-width:600px;max-height:200px;overflow:auto;background:#16213e;
    padding:1rem;border-radius:8px;font-size:0.85rem;margin-bottom:1.5rem;
    white-space:pre-wrap;word-break:break-all;
  }
  #crash-recovery-overlay button {
    background:#e74c3c;color:#fff;border:none;padding:0.75rem 2rem;
    border-radius:8px;font-size:1rem;cursor:pointer;margin:0.5rem;
  }
  #crash-recovery-overlay button.secondary { background:#2c3e50; }
`;

function showCrashRecovery(message: string) {
  // Avoid stacking multiple overlays
  if (document.getElementById('crash-recovery-overlay')) return;

  const style = document.createElement('style');
  style.textContent = CRASH_STYLE;
  document.head.appendChild(style);

  const overlay = document.createElement('div');
  overlay.id = 'crash-recovery-overlay';
  const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  overlay.innerHTML = `
    <h2>${escape(siteText('applicationError'))}</h2>
    <p>${escape(siteText('crashRecoverable'))}</p>
    <pre>${escape(message)}</pre>
    <div>
      <button id="crash-reload">${escape(siteText('reloadPage'))}</button>
      <button id="crash-reset" class="secondary">${escape(siteText('resetAndReload'))}</button>
    </div>
  `;
  document.body.appendChild(overlay);

  document.getElementById('crash-reload')!.onclick = () => location.reload();
  document.getElementById('crash-reset')!.onclick = () => {
    try { localStorage.clear(); } catch { /* quota or disabled */ }
    location.reload();
  };
}

window.addEventListener('error', (event) => {
  // Only catch unhandled errors (not ones already caught by React ErrorBoundary)
  if (event.error && !event.defaultPrevented) {
    console.error('[Global] Unhandled error:', event.error);
    // React ErrorBoundary sets event.defaultPrevented — if not set, React didn't catch it
    const msg = event.error?.message || event.error?.toString() || event.message || siteText('unknownError');
    showCrashRecovery(siteText('unhandledError', { message: msg }));
  }
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[Global] Unhandled rejection:', event.reason);
  const msg = event.reason?.message || event.reason?.toString() || siteText('unknownRejection');
  showCrashRecovery(siteText('unhandledRejection', { message: msg }));
});

// ── React mount ──────────────────────────────────────────────────────────

const mount = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <HashRouter>
        <ResourceProgress />
        <SiteUpdate />
        <Suspense fallback={<RouteLoading />}>
          <DismissStartup />
          <Routes>
            <Route path="/" element={<App />} />
            <Route path="/repo" element={<ScriptRepository />} />
            <Route path="/repo/preview" element={<ScriptPreview />} />
            <Route path="/repo/:scriptName" element={<ScriptPreview />} />
            <Route path="/changelog" element={<Changelog />} />
            <Route path="/all-characters" element={<AllCharacters />} />
            <Route path="/image-gen" element={<ImageGen />} />
            <Route path="/shared/:shareId" element={<ScriptPreview />} />
          </Routes>
        </Suspense>
      </HashRouter>
    </I18nProvider>
  </StrictMode>,
)

// The initial script must not render against an unloaded game dictionary.
if (configStore.languageLoading) {
  void configStore.whenLanguageReady().then(mount)
} else mount()

