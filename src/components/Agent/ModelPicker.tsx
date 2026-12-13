import { useState } from 'react';
import { Menu, MenuItem } from '@mui/material';
import { Check, ChevronDown, Settings2 } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { agentStore } from '../../stores/AgentStore';
import { PROVIDER_PRESETS, getProviderConfig, modelSupportsVision } from '../../utils/agentApiConfig';
import { useTranslation } from '../../utils/i18n';

const labels = new Map([
  ['deepseek-flash', 'DeepSeek V4.1 Flash'],
  ['deepseek-v4-pro', 'DeepSeek V4 Pro'],
  ['gpt-6.3-astra', 'GPT-6.3 Astra'],
  ['gpt-6.2-sol', 'GPT-6.2 Sol'],
  ['gpt-6.1-terra', 'GPT-6.1 Terra'],
  ['gpt-6-luna', 'GPT-6 Luna'],
  ['gpt-5.5', 'GPT-5.5'],
  ['gpt-5.4-mini', 'GPT-5.4 Mini'],
  ['claude-sonnet-5-5', 'Claude Sonnet 5.5'],
  ['claude-haiku-5-5', 'Claude Haiku 5.5'],
  ['claude-opus-5-5', 'Claude Opus 5.5'],
  ['claude-fable-5-2', 'Claude Fable 5.2'],
  ['claude-sonnet-4-6', 'Claude Sonnet 4.6'],
  ['gemini-4-hydrogen', 'Gemini 4 Hydrogen'],
  ['gemini-4-neon', 'Gemini 4 Neon'],
  ['gemini-4-carbon', 'Gemini 4 Carbon'],
  ['gemini-3.8-flash', 'Gemini 3.8 Flash'],
  ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash Lite'],
]);

function label(id: string) {
  return labels.get(id) ?? id;
}

const ModelPicker = observer(({ configure }: { configure: (id?: string) => void }) => {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const current = agentStore.selectedProvider;
  const model = agentStore.apiConfig.model;
  const provider = PROVIDER_PRESETS.find(p => p.id === current);
  const above = !!anchor && window.innerHeight - anchor.getBoundingClientRect().bottom < 320;
  const providers = [...PROVIDER_PRESETS, { id: 'custom', icon: '', models: [] as string[] }]
    .sort((a, b) => Number(b.id === current) - Number(a.id === current));
  return <>
    <button type="button" className="st-model" aria-label={t('agent.model')} aria-haspopup="menu"
      aria-expanded={!!anchor} disabled={agentStore.status === 'thinking'} onClick={e => setAnchor(e.currentTarget)}>
      {provider && <img alt="" width={17} height={17} src={provider.icon} />}
      <span key={model}>{label(model) || t('agent.custom')}</span><ChevronDown size={14} />
    </button>
    <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} transitionDuration={160}
      anchorOrigin={{ vertical: above ? 'top' : 'bottom', horizontal: 'left' }}
      transformOrigin={{ vertical: above ? 'bottom' : 'top', horizontal: 'left' }}
      slotProps={{ paper: { className: 'st-model-menu' }, list: { 'aria-label': t('agent.model') } }}>
      {providers.flatMap(p => {
        const active = p.id === current;
        const config = active ? agentStore.apiConfig : getProviderConfig(p.id);
        if (!active && p.id === 'custom' && !config.model) return [];
        const choices = active ? [...new Set([config.model, ...p.models])] : [config.model];
        return choices.map(id => {
          const selected = active && id === model;
          const setup = !config.apiKey;
          return <MenuItem key={p.id + id} selected={selected} role="menuitemradio" aria-checked={selected}
            disabled={!!agentStore.messages.at(-1)?.streaming} onClick={() => {
              setAnchor(null);
              if (setup && !active) return configure(p.id);
              if (!active) agentStore.setProvider(p.id);
              if (id !== agentStore.apiConfig.model) agentStore.updateApiConfig({ model: id });
            }}>
            {p.icon ? <img alt="" width={18} height={18} src={p.icon} /> : <Settings2 size={18} />}
            <span>{label(id) || t('agent.custom')}
              {setup && !active ? <small>{t('agent.connect')}</small> : !modelSupportsVision(id) && <small>{t('agent.textOnly')}</small>}
            </span>
            {selected && <Check size={17} />}
          </MenuItem>;
        });
      })}
    </Menu>
  </>;
});
export default ModelPicker;
