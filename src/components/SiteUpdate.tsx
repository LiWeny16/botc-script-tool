import { useEffect, useSyncExternalStore } from 'react';
import { Box, Button, Snackbar, Stack, Typography } from '@mui/material';
import { RefreshCw, ArrowUpCircle } from 'lucide-react';
import { useTranslation } from '../utils/i18n';
import { loadCachedScriptData } from '../utils/jsonSafety';
import { scriptStore } from '../stores/ScriptStore';

type Release = { version: string; build: string; assets: string };
declare const __APP_RELEASE__: Release;
const current = __APP_RELEASE__;
type Status = 'idle' | 'pending' | 'failed' | 'current' | 'available' | 'unsafe';
let state: { status: Status; next?: Release; dismissed?: string } = { status: 'idle' };
const subscribers = new Set<() => void>();
const subscribe = (callback: () => void) => {
  subscribers.add(callback);
  return () => { subscribers.delete(callback); };
};
const snapshot = () => state;
function publish(value: Partial<typeof state>) {
  state = { ...state, ...value };
  subscribers.forEach(fn => fn());
}
let lastCheck = 0;
let checking = false;
async function check(manual = false) {
  if (checking || (!manual && (document.hidden || Date.now() - lastCheck < 300000))) return;
  checking = true;
  lastCheck = Date.now();
  if (manual) publish({ status: 'pending', dismissed: undefined });
  try {
    const response = await fetch('/version.json?check=' + lastCheck, {
      cache: 'no-store', signal: AbortSignal.timeout(6500), credentials: 'omit',
    });
    if (!response.ok) throw Error();
    const next: Release = await response.json();
    if (!/^[a-f0-9]{12}$/.test(next.build) || !/^\d+\.\d+\.\d+([+-][\w.-]+)?$/.test(next.version)) throw Error();
    if (next.build === current.build) publish({ status: 'current', next: undefined });
    else publish({ status: 'available', next });
  } catch {
    if (manual) publish({ status: 'failed', next: undefined });
  } finally {
    checking = false;
  }
}

function reload() {
  if (!state.next) return;
  // The editor already autosaves. Check the persisted document without
  // overwriting another tab's changes or losing an oversized local draft.
  if (location.hash.split('?')[0].match(/^(#\/?)?$/) && scriptStore.originalJson) {
    const saved = loadCachedScriptData();
    if (!saved || saved.originalJson !== scriptStore.originalJson ||
        saved.customTitle !== scriptStore.customTitle || saved.customAuthor !== scriptStore.customAuthor) {
      publish({ status: 'unsafe' });
      return;
    }
  }
  const url = new URL(location.href);
  url.searchParams.set('_build', state.next.build);
  location.replace(url.href);
}

function versionLabel(release: Release) {
  return 'v' + release.version + (release.version === current.version ? ' · ' + release.build.slice(0, 7) : '');
}

export function VersionSettings() {
  const { status, next } = useSyncExternalStore(subscribe, snapshot);
  const { t } = useTranslation();
  return <Box data-version-settings sx={{ mb: 2.5, p: 1.75, borderRadius: 2, bgcolor: '#edf3ef', color: '#183b32' }}>
    <Stack direction="row" sx={{ flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
      <Typography variant="body2" fontWeight={600}>{t('site.release.version')} {versionLabel(current)}</Typography>
      <Button size="small" variant="outlined" color="inherit" disabled={status === 'pending'} onClick={() => void check(true)}
        startIcon={<RefreshCw size={15} />} sx={{ textTransform: 'none' }}>
        {t(status === 'pending' ? 'site.release.pending' : 'site.release.check')}
      </Button>
    </Stack>
    <Box role="status" sx={{ fontSize: 14 }}>
      {status === 'failed' && t('site.release.failed')}
      {status === 'current' && t('site.release.current')}
      {status === 'unsafe' && t('site.release.unsafe')}
      {status === 'available' && next && <>{t('site.release.available').replace('{version}', versionLabel(next))}
        <Button size="small" onClick={reload}>{t('site.release.reload')}</Button></>}
    </Box>
  </Box>;
}

export function SiteUpdate() {
  const { t } = useTranslation();
  const { status, next, dismissed } = useSyncExternalStore(subscribe, snapshot);
  useEffect(() => {
    const initial = new URL(location.href);
    if (initial.searchParams.has('_build')) {
      initial.searchParams.delete('_build');
      history.replaceState(history.state, '', initial);
    }
    const periodic = () => void check();
    const first = window.setTimeout(periodic, 6000);
    const timer = window.setInterval(periodic, 20 * 60 * 1000);
    document.addEventListener('visibilitychange', periodic);
    window.addEventListener('online', periodic);
    return () => {
      clearTimeout(first); clearInterval(timer);
      document.removeEventListener('visibilitychange', periodic);
      window.removeEventListener('online', periodic);
    };
  }, []);
  if (!next || next.build === dismissed || status === 'pending') return null;
  const dismiss = () => publish({ dismissed: next.build });
  return <Snackbar open anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} sx={{ '@media print': { display: 'none' } }}>
    <Box role="status" data-update-toast sx={{ bgcolor: '#183b32', color: '#fffdf7', borderRadius: 2, p: 2,
      boxShadow: '0 5px 24px #13291f38', width: 'min(330px, 100%)', overflowWrap: 'anywhere' }}>
      <Stack direction="row" spacing={1} alignItems="center"><ArrowUpCircle size={18} />
        <Typography variant="body2" fontWeight={600}>{t('site.release.available').replace('{version}', versionLabel(next))}</Typography>
      </Stack>
      <Typography variant="body2" sx={{ mt: 0.75, color: '#e6ece8' }}>{t(status === 'unsafe' ? 'site.release.unsafe' : 'site.release.save')}</Typography>
      <Stack direction="row" justifyContent="flex-end" spacing={1} sx={{ mt: 1.5, '& button': { textTransform: 'none' } }}>
        <Button size="small" color="inherit" onClick={dismiss}>{t('site.release.later')}</Button>
        <Button size="small" onClick={reload} sx={{ bgcolor: '#fff8e7', color: '#16372c', px: 1.5, '&:hover': { bgcolor: '#f2e7c8' } }}>
          {t('site.release.reload')}
        </Button>
      </Stack>
    </Box>
  </Snackbar>;
}
