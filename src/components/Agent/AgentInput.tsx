import { useEffect, useState } from 'react';
import { AttachmentPrimitive, ComposerPrimitive, useAuiState, WebSpeechDictationAdapter } from '@assistant-ui/react';
import { ArrowUp, Mic, MicOff, Plus, Settings2, Square, X } from 'lucide-react';
import { Tooltip } from '@mui/material';
import ModelPicker from './ModelPicker';
import { observer } from 'mobx-react-lite';
import { agentStore } from '../../stores/AgentStore';
import { PROVIDER_PRESETS, modelSupportsVision } from '../../utils/agentApiConfig';
import { useTranslation } from '../../utils/i18n';
import { maxImages } from './imageAttachment';

function Attachment() {
  const { t } = useTranslation();
  const file = useAuiState(s => s.attachment.file);
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <AttachmentPrimitive.Root className="st-thumb">
    {src && <img src={src} alt={file?.name} />}
    <AttachmentPrimitive.Remove aria-label={t('agent.removeImage')}><X size={13} /></AttachmentPrimitive.Remove>
  </AttachmentPrimitive.Root>;
}

interface InputProps { configure: (id?: string) => void; imageError: boolean; clearImageError: () => void }

const AgentInput = observer(({ configure, imageError, clearImageError }: InputProps) => {
  const { t } = useTranslation();
  const count = useAuiState(s => s.composer.attachments.length);
  const running = agentStore.status === 'thinking';
  const configured = agentStore.isConfigured;
  const provider = PROVIDER_PRESETS.find(p => p.id === agentStore.selectedProvider);
  const model = agentStore.apiConfig.model;
  const vision = modelSupportsVision(model);
  const blocked = count > maxImages || (count > 0 && !vision);
  const dictating = useAuiState(s => !!s.composer.dictation);
  const voice = WebSpeechDictationAdapter.isSupported();

  return (
    <footer className="st-footer">

      {(imageError || blocked) && <div role="alert" className="st-warning">
        {t(blocked && !vision ? 'agent.imageVisionHint' : 'agent.imageLimit')}
        {blocked && !vision && provider?.id === 'deepseek' && <button
          type="button" disabled={running} onClick={() => agentStore.updateApiConfig({ model: 'deepseek-flash' })}>DeepSeek Flash</button>}
        {imageError && <button aria-label={t('common.close')} onClick={clearImageError}><X size={15} /></button>}
      </div>}
      <ComposerPrimitive.Root className="st-compose" onSubmit={e => {
        if (blocked || !configured) { e.preventDefault(); if (!configured) configure(); }
      }}>
        <div className="st-attachments"><ComposerPrimitive.Attachments components={{ Attachment }} /></div>
        <ComposerPrimitive.Input rows={2} maxRows={6} aria-label={t('agent.inputPlaceholder')}
          placeholder={t('agent.inputPlaceholder')} />
        <div className="st-toolbar">
          <Tooltip title={t('agent.imageLimit')}>
            <ComposerPrimitive.AddAttachment aria-label={t('agent.attachImage')}><Plus size={20} /></ComposerPrimitive.AddAttachment>
          </Tooltip>
          <ModelPicker configure={configure} />
          {dictating ? <ComposerPrimitive.StopDictation className="st-listening" aria-label={t('agent.stopMic')}><MicOff size={18} /></ComposerPrimitive.StopDictation>
            : voice ? <Tooltip title={t('agent.mic')}><ComposerPrimitive.Dictate aria-label={t('agent.mic')}><Mic size={18} /></ComposerPrimitive.Dictate></Tooltip>
            : <Tooltip title={t('agent.noMic')}><span><button type="button" disabled aria-label={t('agent.noMic')}><MicOff size={18} /></button></span></Tooltip>}
          {running ? <ComposerPrimitive.Cancel className="st-send" aria-label={t('agent.stop')}><Square size={14} fill="currentColor" /></ComposerPrimitive.Cancel>
            : <ComposerPrimitive.Send className="st-send" disabled={blocked || !configured} aria-label={t('agent.send')}><ArrowUp size={19} /></ComposerPrimitive.Send>}
        </div>
      </ComposerPrimitive.Root>
      {!configured && <div className="st-setup">
        <button onClick={() => configure()} aria-label={t('agent.apiConfig')}><Settings2 size={14} />{t('agent.connect')}</button>
      </div>}
    </footer>
  );
});
export default AgentInput;
