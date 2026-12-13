import { useEffect, useMemo, useState } from 'react';
import {
  AssistantRuntimeProvider, ComposerPrimitive, ThreadPrimitive, WebSpeechDictationAdapter, WebSpeechSynthesisAdapter,
  useExternalStoreRuntime, type ThreadMessageLike,
} from '@assistant-ui/react';
import { Button, Dialog, DialogActions, DialogTitle, Tooltip } from '@mui/material';
import { ArrowDown, BookOpen, Maximize2, Minimize2, Settings2, Trash2, X } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { LANG_TO_BCP47 } from '../../utils/languages';
import { configStore } from '../../stores/ConfigStore';
import { useTranslation } from '../../utils/i18n';
import { agentStore, type AgentMessage } from '../../stores/AgentStore';
import AgentBubble from './AgentBubble';
import AgentInput from './AgentInput';
import AgentSettings from './AgentSettings';
import { imageAdapter } from './imageAttachment';
import './agent.css';

function convertMessage(m: AgentMessage): ThreadMessageLike {
  return {
    id: m.id, role: m.role, createdAt: new Date(m.timestamp),
    content: [
      ...(m.images ?? []).map(image => ({ type: 'image' as const, image })),
      ...(m.content ? [{ type: 'text' as const, text: m.content }] : []),
    ],
    ...(m.streaming ? { status: { type: 'running' as const } } : {}),
  };
}

const Suggestions = observer(() => {
  const { t } = useTranslation();
  const prompts = agentStore.editing ? ['agent.e1', 'agent.e2', 'agent.e3'] as const : ['agent.s1', 'agent.s2', 'agent.s3'] as const;
  return <div className="st-prompts" key={prompts[0]}>
    {prompts.map(key => <ThreadPrimitive.Suggestion key={key} prompt={t(key)} send={false}
      onClick={() => document.querySelector<HTMLTextAreaElement>('.st-compose textarea')?.focus()}>
      {t(`${key}Short`)}
    </ThreadPrimitive.Suggestion>)}
  </div>;
});

const AgentDialog = observer(() => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [settings, setSettings] = useState<string>();
  const [confirmClear, setConfirmClear] = useState(false);
  const [imageError, setImageError] = useState(false);
  const running = agentStore.status === 'thinking';
  const open = agentStore.dialogOpen;
  const editing = agentStore.editing;
  const empty = !agentStore.messages.length;
  const language = configStore.language;
  const adapters = useMemo(() => ({
    attachments: imageAdapter(setImageError),
    dictation: WebSpeechDictationAdapter.isSupported() ?
      new WebSpeechDictationAdapter({ language: LANG_TO_BCP47[language], continuous: false }) : undefined,
    speech: 'speechSynthesis' in window ? new WebSpeechSynthesisAdapter() : undefined,
  }), [language]);

  const runtime = useExternalStoreRuntime({
    messages: agentStore.messages.slice(), convertMessage, isRunning: running,
    isSendDisabled: !agentStore.isConfigured,
    adapters,
    setMessages: list => agentStore.switchBranch(list),
    onNew: async message => {
      const text = message.content.filter(p => p.type === 'text').map(p => p.text).join('\n');
      const images = (message.attachments ?? []).flatMap(a => a.content.filter(p => p.type === 'image').map(p => p.image));
      await agentStore.sendMessage(text, images);
    },
    onCancel: async () => agentStore.cancelGeneration(),
    onReload: id => agentStore.retry(id),
  });
  useEffect(() => {
    if (open && !settings && !confirmClear && matchMedia('(pointer:fine)').matches) {
      document.querySelector<HTMLTextAreaElement>('.st-compose textarea')?.focus({ preventScroll: true });
    }
  }, [open, settings, confirmClear]);

  useEffect(() => {
    if (!open && runtime.thread.composer.getState().dictation) runtime.thread.composer.stopDictation();
  }, [open, runtime]);

  if (!open) return null;
  const expandLabel = t(expanded ? 'agent.collapse' : 'agent.expand');
  const configure = (id = agentStore.selectedProvider) => setSettings(id);
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ThreadPrimitive.Root role="dialog" aria-label={t('agent.title')} className={'st-panel' + (expanded ? ' st-wide' : '')}
        onKeyDown={event => {
          event.stopPropagation();
          if (event.key === 'Escape' && !running && !event.nativeEvent.isComposing && !event.defaultPrevented) agentStore.setDialogOpen(false);
        }}>
        <header className="st-header">
          <BookOpen size={18} /><strong>{t('agent.title')}</strong>
          <div className="st-mode" data-editing={editing}>
            {[false, true].map(edit => <Tooltip key={String(edit)} title={t(edit ? 'agent.editing' : 'agent.official')}>
              <button type="button" aria-label={t(edit ? 'agent.edit' : 'agent.ask')} aria-pressed={editing === edit} disabled={running} onClick={() => agentStore.setEditing(edit)}>
                {t(edit ? 'agent.edit' : 'agent.ask')}
              </button>
            </Tooltip>)}
          </div>
          <Tooltip title={t('agent.apiConfig')}><button aria-label={t('agent.apiConfig')} onClick={() => configure()} disabled={running}><Settings2 /></button></Tooltip>
          {!empty && <Tooltip title={t('agent.clear')}><button aria-label={t('agent.clear')}
            onClick={() => setConfirmClear(true)}><Trash2 /></button></Tooltip>}
          <Tooltip title={expandLabel}><button className="st-resize" aria-label={expandLabel} onClick={() => setExpanded(!expanded)}>
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </button></Tooltip>
          <Tooltip title={t('common.close')}><button aria-label={t('common.close')} onClick={() => agentStore.setDialogOpen(false)}><X /></button></Tooltip>
        </header>
        <ComposerPrimitive.AttachmentDropzone className={'st-body' + (empty ? ' st-empty' : '')}>
          {empty && <section key={String(editing)} className="st-welcome">
            <h3>{t(editing ? 'agent.editTitle' : 'agent.askTitle')}</h3>
            <p>{t(editing ? 'agent.editing' : 'agent.official')}</p>
          </section>}
          <ThreadPrimitive.Viewport className="st-viewport">
            <ThreadPrimitive.Messages components={{ Message: AgentBubble }} />
          </ThreadPrimitive.Viewport>
          <div className="st-jump">
            <ThreadPrimitive.ScrollToBottom aria-label={t('agent.scroll')}><ArrowDown size={17} /></ThreadPrimitive.ScrollToBottom>
          </div>
          <AgentInput configure={configure} imageError={imageError} clearImageError={() => setImageError(false)} />
          {empty && <Suggestions />}
        </ComposerPrimitive.AttachmentDropzone>
      </ThreadPrimitive.Root>
      {settings && <AgentSettings initialProvider={settings} onClose={() => setSettings(undefined)} />}
      <Dialog className="st-dialog" open={confirmClear} onClose={() => setConfirmClear(false)}>
        <DialogTitle>{t('agent.clearConfirm')}</DialogTitle>
        <DialogActions>
          <Button onClick={() => setConfirmClear(false)}>{t('common.cancel')}</Button>
          <Button color="error" onClick={() => { agentStore.clearHistory(); setConfirmClear(false); }}>{t('agent.clear')}</Button>
        </DialogActions>
      </Dialog>
    </AssistantRuntimeProvider>
  );
});
export default AgentDialog;
