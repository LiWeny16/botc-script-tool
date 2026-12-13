import { useState } from 'react';
import { ActionBarPrimitive, BranchPickerPrimitive, MessagePrimitive, useAuiState } from '@assistant-ui/react';
import { observer } from 'mobx-react-lite';
import { BookOpen, Check, Copy, Download, ExternalLink, RefreshCcw, ChevronLeft, ChevronRight, Volume2, VolumeX, X } from 'lucide-react';
import { Dialog, IconButton, Tooltip } from '@mui/material';
import MarkdownIt from 'markdown-it';
import { agentStore, type AgentToolCall } from '../../stores/AgentStore';
import { isWikiSource } from '../../utils/agentKnowledge';
import { getCharacterDictionary, getCharacterInDictionary } from '../../data/canonicalCharacters';
import { useTranslation, type TranslationKey } from '../../utils/i18n';
import { siteText, type SiteTextKey } from '../../utils/siteText';

// Only the retrieval layer supplies links. Do not embed model-generated remote images.
const md = new MarkdownIt({ breaks: true, html: false, linkify: false }).disable(['image', 'link', 'autolink']);

function Markdown({ text }: { text: string }) {
  return <div className="st-markdown" dangerouslySetInnerHTML={{ __html: md.render(text) }} />;
}

function ImagePart({ image }: { image: string }) {
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();
  return <>
    <button className="st-picture" onClick={() => setOpen(true)}><img src={image} alt={t('agent.expand')} /></button>
    <Dialog className="st-dialog" open={open} maxWidth="lg" onClose={() => setOpen(false)}>
      <IconButton aria-label={t('common.close')} sx={{ position: 'absolute', right: 4, top: 4, bgcolor: 'white' }}
        onClick={() => setOpen(false)}><X /></IconButton>
      <img src={image} alt={t('agent.attachImage')} style={{ objectFit: 'contain', maxHeight: '90dvh' }} />
    </Dialog>
  </>;
}

const actionLabels: Record<string, TranslationKey> = {
  replace_character: 'agent.replace', update_title_info: 'agent.titleAction', set_ui_config: 'agent.layoutAction',
  set_theme: 'ui.theme', get_ui_config: 'ui.settings', search_knowledge: 'agent.sources',
  reset_ui_config: 'ui.resetUISettings', export_json: 'agent.download', get_script_summary: 'agent.e1Short',
};
const additionalActionLabels: Record<string, SiteTextKey> = {
  search_characters: 'toolSearchCharacters', get_editor_guide: 'toolEditorGuide', get_layout: 'toolGetLayout',
  get_config: 'toolGetConfig', get_night_order: 'toolGetNightOrder', list_jinx: 'toolListJinx',
  add_character: 'toolAddCharacter', remove_character: 'toolRemoveCharacter', update_character: 'toolUpdateCharacter',
  get_script_json: 'toolGetScriptJson', set_header_layout: 'toolHeaderLayout', update_tower: 'toolUpdateTower',
  set_config: 'toolSetConfig', update_night_order: 'toolUpdateNightOrder', add_custom_jinx: 'toolAddJinx',
  remove_custom_jinx: 'toolRemoveJinx', update_jinx: 'toolUpdateJinx', add_special_rule: 'toolAddRule',
  edit_special_rule: 'toolEditRule', remove_special_rule: 'toolRemoveRule', manage_second_page: 'toolManageSecondPage',
  reorder_characters: 'toolReorderCharacters', import_json: 'toolImportJson',
};
const actionLabel = (name: string, t: (key: TranslationKey) => string) =>
  actionLabels[name] ? t(actionLabels[name]) : additionalActionLabels[name] ? siteText(additionalActionLabels[name]) : name.replaceAll('_', ' ');

function ChangePreview({ name, args }: { name: string; args: unknown }) {
  const { t, language } = useTranslation();
  const fields: Record<string, TranslationKey> = {
    enableTwoPageMode: 'ui.enableTwoPageMode', enableStorytellerNightOrderSheet: 'ui.enableStorytellerNightOrderSheet',
    theme: 'ui.theme', title: 'input.titleLabel', author: 'input.authorLabel', old_id: 'agent.replace',
  };
  const localizedFields: Record<string, TranslationKey> = {
    character_id: 'characterName', name: 'characterName', team: 'team', ability: 'ability', image: 'imageUrl',
    firstNight: 'firstNight', otherNight: 'otherNight', firstNightReminder: 'firstNightReminder',
    otherNightReminder: 'otherNightReminder', reason: 'customJinx.description',
  };
  const values: Record<string, TranslationKey> = { sakura: 'ui.themeSakura', none: 'ui.themeNone', christmas: 'ui.themeChristmas' };
  const payload = args && typeof args === 'object' ? args : {};
  const patch = name === 'set_ui_config' && 'updates' in payload ? payload.updates : payload;
  const entries = Object.entries(patch ?? {});
  const format = (key: string, value: unknown) => {
    if (typeof value === 'boolean') return t(value ? 'agent.on' : 'agent.off');
    if (key === 'theme' && typeof value === 'string' && Object.hasOwn(values, value)) return t(values[value]);
    if (key === 'team' && language !== 'cn' && language !== 'en' && typeof value === 'string'
      && ['townsfolk', 'outsider', 'minion', 'demon', 'traveler', 'fabled', 'loric'].includes(value)) return t(value as TranslationKey);
    if (key === 'a4ExportScale') return value + '%';
    if (key === 'character_id' && typeof value === 'string') {
      return getCharacterInDictionary(getCharacterDictionary(language), value)?.name ?? value;
    }
    return typeof value === 'string' ? value : JSON.stringify(value);
  };
  const replace = name === 'replace_character' && 'old_id' in payload && 'new_id' in payload;
  return <>
    <strong>{actionLabel(name, t)}</strong>
    {name === 'reset_ui_config' && <p role="alert">{t('agent.resetWarning')}</p>}
    {name === 'import_json' && <p role="alert">{t('agent.importWarning')}</p>}
    {replace ? <p>{format('character_id', payload.old_id)} → {format('character_id', payload.new_id)}</p>
      : <div className="st-change">{entries.map(([key,value]) => <div key={key}>
        <span>{key === 'a4ExportScale' ? 'A4' : Object.hasOwn(fields, key) ? t(fields[key])
          : language !== 'cn' && language !== 'en' && Object.hasOwn(localizedFields, key) ? t(localizedFields[key]) : key}</span>
        <b>{format(key,value)}</b>
      </div>)}</div>}
    <details><summary>{t('agent.details')}</summary><pre>{name}{'\n'}{JSON.stringify(args, null, 2)}</pre></details>
  </>;
}

function ToolCall({ call }: { call: AgentToolCall }) {
  const { t } = useTranslation();
  const { toolName, toolInput, toolResult } = call;
  const data = toolResult && typeof toolResult === 'object' ? toolResult : null;
  const json = data && 'json' in data && typeof data.json === 'string' ? data.json : '';
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = 'script.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return <details className="st-tool">
    <summary>{actionLabel(toolName, t)} {data && 'error' in data ? '!' : toolResult == null ? '…' : '✓'}</summary>
    <pre>{JSON.stringify({ input: toolInput, output: toolResult }, null, 2)}</pre>
    {json && <div className="st-actions">
      <button onClick={download}><Download size={14} />{t('agent.download')}</button>
      <button onClick={() => navigator.clipboard.writeText(json)}><Copy size={14} />{t('agent.copy')}</button>
    </div>}
  </details>;
}

const AgentBubble = observer(() => {
  const { t } = useTranslation();
  const id = useAuiState(s => s.message.id);
  const speaking = useAuiState(s => !!s.message.speech);
  const copied = useAuiState(s => s.message.isCopied);
  const last = useAuiState(s => s.message.isLast);
  const msg = agentStore.messages.find(m => m.id === id);
  if (!msg) return null;
  if (msg.role === 'user') return (
    <MessagePrimitive.Root className="st-user">
      {msg.hadImages && !msg.images?.length && <small>{t('agent.imageExpired')}</small>}
      <MessagePrimitive.Parts components={{ Image: ImagePart }} />
    </MessagePrimitive.Root>
  );
  const sources = msg.sources?.filter(isWikiSource) ?? [];
  return (
    <MessagePrimitive.Root className="st-reply" data-error={!!msg.isError}>
      {msg.summary && <details className="st-tool"><summary>{t('agent.summary')}</summary><Markdown text={msg.summary} /></details>}
      {msg.toolCalls?.filter(tc => !agentStore.approvals.some(a => a.id === tc.toolCallId)).map(tc => <ToolCall key={tc.toolCallId} call={tc} />)}
      {msg.streaming && agentStore.approvals.map(item => <section className="st-approval" aria-label={t('agent.approveTitle')} key={item.id}>
        <ChangePreview name={item.name} args={item.args} />
        <div className="st-actions">
          <button onClick={() => agentStore.decide(item.id, false)}>{t('agent.reject')}</button>
          <button onClick={() => agentStore.decide(item.id, true)}>{t('agent.approve')}</button>
        </div>
      </section>)}
      <MessagePrimitive.Parts components={{ Text: Markdown }} />
      {msg.streaming && <div role="status" className="st-running">{agentStore.approvals.length ? t('agent.awaiting') : t('agent.streamingHint')}</div>}
      {sources.length > 0 && <details className="st-sources">
        <summary><BookOpen size={14} /> {t('agent.sources')} · {sources.length}</summary>
        {sources.map((s, i) => <div key={i}>
          <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title} {s.section} <ExternalLink size={12} /></a>
          <p>{s.snippet}</p>
        </div>)}
      </details>}
      {!msg.streaming && <ActionBarPrimitive.Root className="st-actions">
        <Tooltip title={t('agent.copy')}><ActionBarPrimitive.Copy aria-label={t('agent.copy')}>
          {copied ? <Check size={15} /> : <Copy size={15} />}
        </ActionBarPrimitive.Copy></Tooltip>
        {'speechSynthesis' in window && (speaking ?
          <ActionBarPrimitive.StopSpeaking aria-label={t('agent.stopSpeak')}><VolumeX size={16} /></ActionBarPrimitive.StopSpeaking> :
          <Tooltip title={t('agent.speak')}><ActionBarPrimitive.Speak aria-label={t('agent.speak')}><Volume2 size={16} /></ActionBarPrimitive.Speak></Tooltip>)}
        {last && agentStore.canRetry && <Tooltip title={t('agent.retry')}><ActionBarPrimitive.Reload aria-label={t('agent.retry')}><RefreshCcw size={15} /></ActionBarPrimitive.Reload></Tooltip>}
        {agentStore.status !== 'thinking' && <BranchPickerPrimitive.Root hideWhenSingleBranch className="st-branches">
          <BranchPickerPrimitive.Previous aria-label={t('agent.previous')}><ChevronLeft size={16} /></BranchPickerPrimitive.Previous>
          <BranchPickerPrimitive.Number /> / <BranchPickerPrimitive.Count />
          <BranchPickerPrimitive.Next aria-label={t('agent.next')}><ChevronRight size={16} /></BranchPickerPrimitive.Next>
        </BranchPickerPrimitive.Root>}
      </ActionBarPrimitive.Root>}
    </MessagePrimitive.Root>
  );
});
export default AgentBubble;
