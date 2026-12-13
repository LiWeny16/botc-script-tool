import { useState } from 'react';
import { Alert, Autocomplete, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  IconButton, InputAdornment, MenuItem, Slider, Stack, TextField, Typography } from '@mui/material';
import { CloudDownload, CloudUpload, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { useTranslation } from '../../utils/i18n';
import { authStore } from '../../stores/AuthStore';
import { agentStore } from '../../stores/AgentStore';
import {
  PROVIDER_PRESETS, getProviderConfig, saveProviderConfig, modelSupportsVision, readGenerationSettings,
  saveApiConfigToCloud, loadApiConfigFromCloud, requestError, type ProviderConfig,
} from '../../utils/agentApiConfig';

function cleanConfig(draft: ProviderConfig) {
  return { ...draft, apiKey: draft.apiKey.trim(), model: draft.model.trim(), baseURL: draft.baseURL.trim().replace(/\/+$/, '') };
}

const AgentSettings = observer(({ onClose, initialProvider }: { onClose: () => void; initialProvider: string }) => {
  const { t, language } = useTranslation();
  const [provider, setProvider] = useState(initialProvider);
  const [initial] = useState<Record<string, ProviderConfig>>(() =>
    Object.fromEntries([...PROVIDER_PRESETS.map(p => p.id), 'custom'].map(id => [id, getProviderConfig(id)])));
  const [drafts, setDrafts] = useState(initial);
  const [visible, setVisible] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [settings, setSettings] = useState(readGenerationSettings);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const preset = PROVIDER_PRESETS.find(p => p.id === provider);
  const draft = drafts[provider];
  const config = cleanConfig(draft);
  const valid = config.model && /^https?:\/\//.test(config.baseURL) && URL.canParse(config.baseURL);
  const patch = (value: Partial<ProviderConfig>) => {
    setMessage(undefined);
    setDrafts(current => ({ ...current, [provider]: { ...current[provider], ...value } }));
  };
  const save = () => {
    for (const [id, pending] of Object.entries(drafts)) {
      if (id !== provider && pending === initial[id]) continue;
      if (!saveProviderConfig(id, cleanConfig(pending))) {
        setMessage({ ok: false, text: t('agent.saveFailed') });
        return;
      }
    }
    try {
      localStorage.setItem('botc-agent-max-tokens', String(settings.maxTokens));
      localStorage.setItem('botc-agent-temperature', String(settings.temperature));
    } catch {
      setMessage({ ok: false, text: t('agent.saveFailed') });
      return;
    }
    agentStore.setProvider(provider);
    onClose();
  };

  const run = async (action: 'test' | 'upload' | 'download') => {
    setBusy(true);
    setMessage(undefined);
    try {
      if (action === 'test') {
        const { testConnection } = await import('../../utils/agentLoop');
        try {
          const ok = await testConnection(config, AbortSignal.timeout(30000));
          setMessage({ ok, text: ok ? t('agent.connected') : t('agent.errorEmptyResponse') });
        } catch (error) {
          const reason = requestError(error, config.apiKey);
          setMessage({ ok: false, text: language === 'cn' || language === 'en' ? reason : t('agent.errorRequestFailed') + reason });
        }
      } else if (action === 'upload') {
        const ok = await saveApiConfigToCloud(config);
        setMessage({ ok, text: t(ok ? 'agent.syncedToCloud' : 'agent.saveFailed') });
      } else {
        const cloud = await loadApiConfigFromCloud();
        if (!cloud?.apiKey) return setMessage({ ok: false, text: t('agent.noCloudConfig') });
        const url = cloud.baseURL?.replace(/\/+$/, '');
        if (url !== config.baseURL && !(provider === 'gemini' && url === config.baseURL + '/openai')) {
          return setMessage({ ok: false, text: t('agent.cloudMismatch') });
        }
        patch({ apiKey: cloud.apiKey });
        setVisible(false);
        setMessage({ ok: true, text: t('agent.loadedFromCloud') });
      }
    } catch { setMessage({ ok: false, text: t('agent.saveFailed') }); }
    finally { setBusy(false); }
  };

  return (
    <Dialog className="st-dialog" open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="agent-settings-title">
      <DialogTitle id="agent-settings-title">{t('agent.apiConfig')}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
            {[...PROVIDER_PRESETS, { id: 'custom', name: t('agent.custom'), icon: '' }].map(item =>
              <Button key={item.id} size="small" disabled={busy} variant={item.id === provider ? 'outlined' : 'text'}
                aria-pressed={item.id === provider} sx={{ textTransform: 'none', minWidth: 0, px: 0.8, gap: 0.6, color: '#242424', fontSize: 12 }}
                onClick={() => { setProvider(item.id); setVisible(false); setMessage(undefined); }}>
                {item.icon && <img src={item.icon} width={16} height={16} alt="" />}
                {item.id === 'gemini' ? 'Gemini' : item.name}
              </Button>)}
          </Box>
          <TextField label={t('agent.apiKey')} size="small" autoComplete="off" value={draft.apiKey}
            disabled={busy} type={visible ? 'text' : 'password'} onChange={e => patch({ apiKey: e.target.value })}
            slotProps={{ input: { endAdornment: <InputAdornment position="end">
              <IconButton size="small" aria-label={t('agent.keyVisibility')} onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
              </IconButton></InputAdornment> } }} />
          <Autocomplete freeSolo forcePopupIcon disableClearable disabled={busy} options={preset?.models ?? []} slotProps={{ paper: { className: 'st-model-menu' } }}
            inputValue={draft.model} value={draft.model} size="small" onInputChange={(_, value, reason) => {
              if (reason !== 'reset') patch({ model: value });
            }} onChange={(_, value) => patch({ model: value })}
            renderInput={params => <TextField {...params} label={t('agent.model')}
              helperText={!modelSupportsVision(config.model) && t('agent.textOnly')} />} />
          <Button variant="text" aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}
            sx={{ alignSelf: 'start', p: 0, fontSize: 12 }}>{advanced ? '−' : '+'} {t('agent.advanced')}</Button>
          {(advanced || !preset || config.baseURL !== preset.baseURL) && <>
            <TextField size="small" disabled={busy} label={t('agent.baseUrl')} value={draft.baseURL}
              onChange={e => patch({ baseURL: e.target.value })} />
            {!preset && <TextField size="small" disabled={busy} select label="API" value={draft.format}
              onChange={e => patch({ format: e.target.value as ProviderConfig['format'] })}>
              <MenuItem value="openai">{t('agent.openaiCompatible')}</MenuItem>
              <MenuItem value="anthropic">{t('agent.anthropicApi')}</MenuItem>
            </TextField>}
          </>}
          {advanced && <Box sx={{ px: 1 }}>
            {(!preset && draft.format === 'openai') && <>
              <Typography variant="caption">{t('agent.temperature')} · {settings.temperature}</Typography>
              <Slider aria-label={t('agent.temperature')} size="small" value={settings.temperature} min={0} max={2} step={0.1}
                onChange={(_, temperature) => setSettings({ ...settings, temperature: Number(temperature) })} />
            </>}
            <Typography variant="caption">{t('agent.maxTokens')} · {settings.maxTokens}</Typography>
            <Slider aria-label={t('agent.maxTokens')} size="small" value={settings.maxTokens} min={512} max={16384} step={512}
              onChange={(_, maxTokens) => setSettings({ ...settings, maxTokens: Number(maxTokens) })} />
          </Box>}
          <Typography variant="caption" color="text.secondary">{t('agent.privacyNotice')} {t('agent.testHint')}</Typography>
          {authStore.isLoggedIn && <Box>
            <Typography variant="caption" display="block">{t('agent.cloudWarning')}</Typography>
            <Button size="small" disabled={busy || !config.apiKey || !valid} startIcon={<CloudUpload size={16} />}
              onClick={() => run('upload')}>{t('agent.saveToCloud')}</Button>
            <Button size="small" disabled={busy} startIcon={<CloudDownload size={16} />}
              onClick={() => run('download')}>{t('agent.loadFromCloud')}</Button>
          </Box>}
          {message && <Alert severity={message.ok ? 'success' : 'warning'} sx={{ overflowWrap: 'anywhere' }}>{message.text}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap' }}>
        <Button disabled={busy || !valid || !config.apiKey} sx={{ mr: 'auto' }} onClick={() => run('test')}>
          {busy && <LoaderCircle size={15} />} {t('agent.test')}
        </Button>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="contained" disabled={busy || !valid} onClick={save}>{t('agent.saveLocal')}</Button>
      </DialogActions>
    </Dialog>
  );
});
export default AgentSettings;
