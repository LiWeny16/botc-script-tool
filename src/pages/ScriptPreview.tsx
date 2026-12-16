import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Paper,
  createTheme,
  Skeleton,
  ThemeProvider,
  CssBaseline,
  GlobalStyles,
  Switch,
  IconButton,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import { Cloud } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { getScriptJsonUrl, loadScriptJson } from '../data/utils/scriptRepository';
import { fallbackCatalog, getCatalog } from '../data/utils/catalog';
import { loadSharedScript } from '../lib/cloudScripts';
import { generateScript } from '../utils/scriptGenerator';
import ScriptRenderer from '../components/ScriptRenderer';
import { THEME_COLORS } from '../theme/colors';
import { useTranslation } from '../utils/i18n';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { trackPreviewScript } from '../utils/analytics';
import type { Script } from '../types';
import { configStore } from '../stores/ConfigStore';
import { uiConfigStore } from '../stores/UIConfigStore';
import ImageExportDialog from '../components/AppSub/ImageExportDialog';
import { appTheme } from '../theme/appTheme';
import { CatalogDataSource, CatalogNotice } from '../components/CatalogNotice';
import { usePendingResource } from '../components/ResourceProgress';

interface CatalogCredit {
  name: string;
  nameEn?: string;
  author: string;
  sourceName: string;
  sourceUrl: string;
  sourceUnverified?: boolean;
  referenceAuthor?: string;
}

interface CatalogNavigationState { fromCatalog?: boolean; credit?: CatalogCredit }

function safeSourceUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}

function comparableJsonUrl(value: string): string {
  try { return decodeURI(value); } catch { return value; }
}

const theme = createTheme({
  breakpoints: {
    values: {
      xs: 0,
      sm: 600,
      md: 960,
      lg: 1280,
      xl: 1920,
    },
  },
  components: {
    MuiDialog: { defaultProps: { disableScrollLock: true } },
    MuiDrawer: { defaultProps: { disableScrollLock: true } },
    MuiMenu: { defaultProps: { disableScrollLock: true } },
    MuiPopover: { defaultProps: { disableScrollLock: true } },
  },
});

const ScriptPreview = observer(() => {
  const { scriptName, shareId } = useParams<{ scriptName?: string; shareId?: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t, language } = useTranslation();
  const [script, setScript] = useState<Script | null>(null);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [originalJson, setOriginalJson] = useState<string>('');
  const [sharedName, setSharedName] = useState<string>('');
  const [exportOpen, setExportOpen] = useState(false);
  const [credit, setCredit] = useState<CatalogCredit | null>(null);
  const tRef = useRef(t);
  tRef.current = t;
  const languageRef = useRef(language);
  languageRef.current = language;

  const isShared = Boolean(shareId);
  const jsonParam = searchParams.get('json');
  const navigationState = location.state as CatalogNavigationState | null;
  const stateCredit = navigationState?.fromCatalog === true ? navigationState.credit : undefined;

  useEffect(() => { window.scrollTo(0, 0); }, [jsonParam, shareId]);

  // A direct catalog link has no router state; look up its credit by JSON URL.
  useEffect(() => {
    let active = true;
    setCredit(null);
    if (shareId || !jsonParam) return () => { active = false; };
    if (stateCredit && typeof stateCredit.name === 'string' && typeof stateCredit.author === 'string'
      && typeof stateCredit.sourceName === 'string' && typeof stateCredit.sourceUrl === 'string') {
      setCredit(stateCredit);
      return () => { active = false; };
    }
    if (!jsonParam.startsWith('/scripts/json/') && !/^https:\/\//i.test(jsonParam)) return () => { active = false; };

    void getCatalog().catch(() => fallbackCatalog).then(({ scripts }) => {
      const match = scripts.find(entry => comparableJsonUrl(entry.jsonUrl) === comparableJsonUrl(jsonParam));
      if (active && match) setCredit(match);
    });
    return () => { active = false; };
  }, [jsonParam, shareId, stateCredit]);

  // Temporarily enable official ID parse mode on preview pages
  useEffect(() => {
    const originalMode = configStore.config.officialIdParseMode;
    configStore.setOfficialIdParseMode(true);
    return () => {
      configStore.setOfficialIdParseMode(originalMode);
    };
  }, []);

  const [attempt, setAttempt] = useState(0);
  const [slow, setSlow] = useState(false);
  const renderedLanguage = useRef(language);
  usePendingResource('script', loading);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setSlow(false);
    setError('');
    setScript(null);
    setOriginalJson('');
    setSharedName('');
    const warn = window.setTimeout(() => setSlow(true), 2500);
    const timeout = window.setTimeout(() => {
      if (!active) return;
      active = false;
      controller.abort();
      setError(tRef.current('site.progress.timeout'));
      setLoading(false);
    }, 10000);

    async function load() {
      let raw: string;
      let name = '';
      if (shareId) {
        const result = await loadSharedScript(shareId, signal);
        if (!result) throw new Error(tRef.current('site.sharedScriptMissing'));
        raw = result.json;
        name = result.name;
      } else if (jsonParam) {
        if (/^(https?:\/\/|\/)/.test(jsonParam)) {
          const response = await fetch(jsonParam, { signal });
          if (!response.ok) throw new Error('HTTP ' + response.status);
          raw = await response.text();
        } else {
          raw = jsonParam.trimStart().startsWith('[') ? jsonParam : decodeURIComponent(jsonParam);
        }
      } else {
        if (!scriptName) throw new Error(tRef.current('error.noScriptName'));
        let decoded = scriptName;
        try { decoded = decodeURIComponent(scriptName); } catch { /* Literal percent sign. */ }
        const url = getScriptJsonUrl(decoded);
        if (!url) throw new Error(tRef.current('error.scriptNotFound') + ' ' + decoded);
        raw = await loadScriptJson(url, signal);
      }
      if (!active) return;
      const preview = generateScript(raw, languageRef.current);
      renderedLanguage.current = languageRef.current;
      setScript(preview);
      setOriginalJson(raw);
      setSharedName(name);
      trackPreviewScript(shareId ? 'shared' : jsonParam?.startsWith('/examples/') ? 'example'
        : scriptName || jsonParam?.startsWith('/scripts/json/') ? 'catalog' : 'import');
    }
    function stopTimers() { window.clearTimeout(warn); window.clearTimeout(timeout); }
    void load().catch(reason => {
      if (active) setError(tRef.current('error.loadFailed') + ' ' + (reason instanceof Error ? reason.message : ''));
    }).finally(() => {
      stopTimers();
      if (active) setLoading(false);
    });
    return () => { active = false; stopTimers(); controller.abort(); };
  }, [scriptName, shareId, jsonParam, attempt]);

  useEffect(() => {
    if (!originalJson || renderedLanguage.current === language) return;
    try {
      setScript(generateScript(originalJson, language));
      renderedLanguage.current = language;
    } catch {
      setError(tRef.current('error.loadFailed'));
    }
  }, [language, originalJson]);

  const handleExportJson = () => {
    if (!originalJson) return;
    try {
      const blob = new Blob([originalJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${script?.title || t('export.defaultScriptName')}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export JSON:', error);
      alert(t('input.exportJsonFailed'));
    }
  };

  const handleBack = () => {
    if (isShared) {
      navigate('/');
    } else if (navigationState?.fromCatalog === true) {
      navigate(-1);
    } else {
      const params = new URLSearchParams();
      for (const key of ['category', 'q', 'page', 'size', 'lang']) {
        const value = searchParams.get(key);
        if (value !== null) params.set(key, value);
      }
      const query = params.toString();
      navigate(query ? `/repo?${query}` : '/repo');
    }
  };

  const sourceHref = safeSourceUrl(credit?.sourceUrl);
  const creditName = language !== 'cn' && credit?.nameEn ? credit.nameEn : credit?.name;
  const sourceLabel = credit?.sourceUnverified ? t('site.catalog.archive') : credit?.sourceName || t('site.catalog.source');
  const catalogAttribution = credit && (
    <Box component="aside" sx={{ maxWidth: 900, mx: 'auto', mt: 1, px: 2, py: 1, borderRadius: 1,
      bgcolor: 'rgba(255, 245, 220, 0.9)', border: '1px solid rgba(111, 82, 43, 0.25)', overflowWrap: 'anywhere' }}>
      <Typography variant="body2" sx={{ color: THEME_COLORS.paper.primary, fontWeight: 600 }}>
        {creditName} · {t('repo.author')}: {credit.author === 'Official' ? t('customJinx.official') : credit.author || t('repo.unknownAuthor')} · {t('site.catalog.source')}: {' '}
        {sourceHref ? <Box component="a" href={sourceHref} target="_blank" rel="noopener noreferrer" sx={{ color: 'inherit', textDecoration: 'underline' }}>{sourceLabel}</Box> : sourceLabel}
        {credit.sourceUnverified && <> · {t('site.catalog.unverified')}</>}
      </Typography>
      {credit.referenceAuthor && <Typography variant="body2">{t('site.catalog.reference').replace('{author}', credit.referenceAuthor)}</Typography>}
      <CatalogDataSource url={jsonParam} />
      <CatalogNotice name={creditName} sourceUrl={sourceHref || ''} />
    </Box>
  );

  if (loading) {
    return (
      <Box sx={{ minHeight: '100dvh', bgcolor: '#f6f1dc', p: 2, textAlign: 'center' }}>
        <Typography role="status" sx={{ color: '#214c40', mt: 2 }}>
          {slow ? t('site.progress.slow') : t('site.progress.script')}
        </Typography>
        <Button onClick={handleBack} startIcon={<ArrowBackIcon />}>{t('common.back')}</Button>
        {slow && <Button onClick={() => setAttempt(n => n + 1)}>{t('site.catalog.retry')}</Button>}
        {catalogAttribution}
        <Box aria-hidden sx={{ maxWidth: 960, mx: 'auto', mt: 3, p: 4, bgcolor: '#fffcf3', borderRadius: 1,
          '@media (prefers-reduced-motion: reduce)': { '& *': { animation: 'none' } } }}>
          <Skeleton width="50%" height={72} sx={{ mx: 'auto', mb: 3 }} />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3 }}>
            {Array.from({ length: 12 }, (_, i) => <Box key={i} sx={{ display: 'flex', gap: 2 }}>
              <Skeleton variant="circular" width={48} height={48} />
              <Box sx={{ flex: 1 }}><Skeleton width="40%" /><Skeleton /><Skeleton width="76%" /></Box>
            </Box>)}
          </Box>
        </Box>
      </Box>
    );
  }

  if (error) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          backgroundColor: '#f5f5f5',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box sx={{ maxWidth: 600, mx: 'auto' }}>
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h5" color="error" sx={{ mb: 2 }}>
              {error}
            </Typography>
            {catalogAttribution}
            <Box sx={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 1, mt: 2 }}>
              <Button startIcon={<ArrowBackIcon />} onClick={handleBack} variant="contained">
                {t('common.back')}
              </Button>
              <Button variant="outlined" onClick={() => setAttempt(n => n + 1)}>{t('site.catalog.retry')}</Button>
              {sourceHref && <Button component="a" href={sourceHref} target="_blank" rel="noopener noreferrer" variant="outlined">
                {t('site.catalog.original')}
              </Button>}
            </Box>
          </Paper>
        </Box>
      </Box>
    );
  }

  if (!script) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          backgroundColor: '#f5f5f5',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Typography>{t('common.loading')}</Typography>
      </Box>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <GlobalStyles
        styles={{
          '@media print': {
            '@page': {
              size: 'A4 portrait',
              margin: 0,
            },
            'body *': {
              visibility: 'hidden !important',
            },
            '#script-preview, #script-preview *, #main_script, #main_script *, #script-preview-2, #script-preview-2 *': {
              visibility: 'visible !important',
            },
            '.MuiContainer-root': {
              padding: '0 !important',
              margin: '0 !important',
              maxWidth: '100% !important',
            },
            '#script-preview': {
              position: 'relative !important',
              left: '0 !important',
              top: '0 !important',
              width: '100vw !important',
              height: '100vh !important',
              margin: '0 !important',
              padding: '0 !important',
              overflow: 'hidden !important',
              pageBreakInside: 'avoid !important',
            },
            '#script-preview:has(~ #script-preview-2)': {
              pageBreakAfter: 'always !important',
            },
            '#script-preview-2': {
              position: 'relative !important',
              left: '0 !important',
              top: '0 !important',
              width: '100vw !important',
              height: '100vh !important',
              margin: '0 !important',
              padding: '0 !important',
              overflow: 'hidden !important',
              pageBreakBefore: 'always !important',
              pageBreakInside: 'avoid !important',
              marginTop: '0 !important',
            },
            '#main_script .MuiBox-root': {
              visibility: 'visible !important',
            },
            '.MuiIconButton-root': {
              display: 'none !important',
            },
            '#preview-control-box': {
              display: 'none !important',
            },
          },
        }}
      />
      <Box sx={{ display: 'flex', flexDirection: 'column' }}>
        <Box
          id="preview-control-box"
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'rgba(254, 250, 240, 0.95)',
            borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
            py: 1.5,
            '@media print': {
              display: 'none !important',
              visibility: 'hidden !important',
            },
          }}
        >
          <Box sx={{ width: '100%' }}>
            <Box
              sx={{
                display: 'flex',
                gap: 1.5,
                flexWrap: 'wrap',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <IconButton
                onClick={handleBack}
                size="small"
                sx={{ color: THEME_COLORS.paper.secondary }}
                aria-label={t('common.back')}
              >
                <ArrowBackIcon />
              </IconButton>

              {isShared && (
                <>
                  <Cloud size={18} strokeWidth={1.8} style={{ color: '#6366f1', flexShrink: 0 }} />
                  <Typography variant="subtitle2" fontWeight={600} noWrap sx={{ maxWidth: 200 }}>
                    {sharedName || t('site.sharedScript')}
                  </Typography>
                </>
              )}

              <IconButton
                onClick={handleExportJson}
                size="small"
                sx={{ color: THEME_COLORS.good }}
                aria-label={t('input.exportJson')}
              >
                <DownloadIcon />
              </IconButton>
              <IconButton
                onClick={() => setExportOpen(true)}
                size="small"
                sx={{ color: THEME_COLORS.paper.primary, width: 40, height: 40 }}
                aria-label={t('input.exportPDF')}
                title={t('input.exportPDF')}
              >
                <PrintIcon />
              </IconButton>
              <Switch
                checked={uiConfigStore.config.enableTwoPageMode}
                onChange={(e) => uiConfigStore.updateConfig({ enableTwoPageMode: e.target.checked })}
                sx={{
                  '& .MuiSwitch-switchBase.Mui-checked': {
                    color: THEME_COLORS.paper.primary,
                  },
                  '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                    backgroundColor: THEME_COLORS.paper.primary,
                  },
                }}
                inputProps={{ 'aria-label': t('ui.enableTwoPageMode') }}
              />
              <LanguageSwitcher />
            </Box>
            {catalogAttribution}
          </Box>
        </Box>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
            backgroundColor: 'background.default',
            '@media print': {
              minHeight: 'auto',
            },
          }}
        >
          <Box
            sx={{
              width: '100%',
              '@media print': {
                maxWidth: '100% !important',
              },
            }}
          >
            <ScriptRenderer script={script} theme={theme} readOnly />
          </Box>
        </Box>
        {exportOpen && <ThemeProvider theme={appTheme}>
          <ImageExportDialog open onClose={() => setExportOpen(false)} language={language} scriptTitle={script.title || 'script'} initialMode="print" script={script} />
        </ThemeProvider>}
      </Box>
    </ThemeProvider>
  );
});

export default ScriptPreview;
