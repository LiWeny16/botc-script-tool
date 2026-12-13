import { lazy, Suspense, useEffect, useState } from 'react';
import { Badge, CircularProgress, Fab } from '@mui/material';
import { BookOpenText, ChevronDown } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useTranslation } from '../../utils/i18n';
import { agentStore } from '../../stores/AgentStore';

const AgentDialog = lazy(() => import('./AgentDialog'));

const AgentFAB = observer(() => {
  const { t } = useTranslation();
  const [mounted, setMounted] = useState(false);
  const open = agentStore.dialogOpen;
  useEffect(() => {
    if (import.meta.env.DEV && new URLSearchParams(location.hash.split('?')[1]).get('ai') === '1') {
      setMounted(true);
      agentStore.setDialogOpen(true);
    }
  }, []);
  return <>
    <Fab aria-label={t('agent.title')} aria-expanded={open}
      onClick={() => { setMounted(true); agentStore.toggleDialog(); }}
      sx={{
        position: 'fixed', bottom: { xs: 20, sm: 24 }, left: { xs: 20, sm: 24 }, zIndex: 1199,
        width: 52, height: 52, display: { xs: open ? 'none' : 'flex', sm: 'flex' },
        bgcolor: '#1e1e1e', color: '#fff', border: '1px solid #ffffff33', boxShadow: '0 4px 16px #2c24162b',
        '&:hover': { bgcolor: '#333333' }, '&:active': { transform: 'scale(.96)' },
        '@media print': { display: 'none' },
      }}>
      <Badge color="error" variant="dot" invisible={agentStore.status !== 'error'}>
        {agentStore.status === 'thinking' ? <CircularProgress size={22} color="inherit" /> :
          open ? <ChevronDown /> : <BookOpenText />}
      </Badge>
    </Fab>
    {mounted && <Suspense fallback={null}><AgentDialog /></Suspense>}
  </>;
});

export default AgentFAB;
