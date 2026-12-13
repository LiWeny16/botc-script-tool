import { makeAutoObservable, runInAction, observable } from 'mobx';
import type { ModelMessage } from 'ai';
import {
  getActiveApiConfig, saveActiveApiConfig, saveSelectedProvider, getSelectedProvider,
  migrateLegacyConfig, modelSupportsVision, requestError, type AgentApiConfig,
} from '../utils/agentApiConfig';
import type { Evidence } from '../utils/agentKnowledge';
import { translations, type TranslationKey } from '../utils/i18n';
import { configStore } from './ConfigStore';

export interface AgentToolCall {
  toolCallId: string;
  toolName: string;
  toolInput: unknown;
  toolResult: unknown;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  images?: string[];
  hadImages?: boolean;
  imageEndpoint?: string;
  sources?: Evidence[];
  summary?: string;
  toolCalls?: AgentToolCall[];
  streaming?: boolean;
  isError?: boolean;
  editing?: boolean;
  timestamp: number;
}

const HISTORY_KEY = 'botc-agent-history';
const MAX_HISTORY = 50;
let msgSeq = 0;
function nextMsgId() { return 'msg_' + Date.now() + '_' + ++msgSeq; }

class AgentStore {
  messages: AgentMessage[] = [];
  approvals: { id: string; name: string; args: unknown; decide: (yes: boolean) => void }[] = [];
  status: 'idle' | 'thinking' | 'error' = 'idle';
  dialogOpen = false;
  editing = false;
  apiConfig: AgentApiConfig;
  selectedProvider: string;
  private controller: AbortController | null = null;

  constructor() {
    migrateLegacyConfig();
    this.selectedProvider = getSelectedProvider();
    this.apiConfig = getActiveApiConfig();
    makeAutoObservable(this, { messages: observable.shallow, approvals: observable.shallow });
    this.loadHistory();
  }

  get isConfigured() {
    const { apiKey, model, baseURL } = this.apiConfig;
    return !!(apiKey.trim() && model.trim() && baseURL.trim());
  }

  setProvider(id: string) {
    this.selectedProvider = id;
    saveSelectedProvider(id);
    this.apiConfig = getActiveApiConfig();
  }

  updateApiConfig(config: Partial<AgentApiConfig>) {
    this.apiConfig = { ...this.apiConfig, ...config };
    saveActiveApiConfig(config);
  }

  setEditing(editing: boolean) { this.editing = editing; }
  setDialogOpen(open: boolean) { this.dialogOpen = open; }
  toggleDialog() { this.dialogOpen = !this.dialogOpen; }

  private t(key: TranslationKey) {
    return translations[configStore.language]?.[key] ?? translations.en[key] ?? key;
  }

  get lastMessages(): ModelMessage[] {
    const messages: ModelMessage[] = [];
    const vision = modelSupportsVision(this.apiConfig.model);
    // Keep at most one batch of pictures. Never replay it to another provider.
    const latestImage = this.messages.slice().reverse().find(m => m.hadImages);
    const history = this.messages.slice(-20);
    for (const [index, m] of history.entries()) {
      if (m.streaming || m.isError) continue;
      if (m.role === 'user' && history[index + 1]?.isError) continue;
      if (m.role === 'assistant') {
        if (messages.length && m.content) messages.push({ role: 'assistant', content: m.content });
      } else if (m === latestImage && m.images?.length && vision && m.imageEndpoint === this.apiConfig.baseURL) {
        messages.push({ role: 'user', content: [
          { type: 'text', text: m.content || this.t('agent.describeImage') },
          ...m.images.map(image => ({ type: 'image' as const, image })),
        ] });
      } else if (m.content || m.hadImages) {
        messages.push({ role: 'user', content: m.content + (m.hadImages ? ' [Previous image unavailable]' : '') });
      }
    }
    return messages;
  }

  switchBranch(messages: readonly AgentMessage[]) {
    if (this.status === 'thinking') return;
    this.messages = messages.slice(-MAX_HISTORY);
    this.status = this.messages.at(-1)?.isError ? 'error' : 'idle';
    this.persistHistory();
  }

  decide(id: string, allow: boolean) {
    const pending = this.approvals.find(item => item.id === id);
    this.approvals = this.approvals.filter(item => item.id !== id);
    pending?.decide(allow);
  }

  private dismissApprovals() {
    for (const approval of this.approvals) approval.decide(false);
    this.approvals = [];
  }

  clearHistory() {
    this.cancelGeneration();
    this.messages = [];
    this.status = 'idle';
    try { localStorage.removeItem(HISTORY_KEY); } catch { /* private mode */ }
  }

  // assistant-ui caches converted messages by identity. Only replace the active row.
  private patchLast(change: Partial<AgentMessage>) {
    const index = this.messages.length - 1;
    this.messages[index] = { ...this.messages[index], ...change };
  }

  cancelGeneration() {
    this.controller?.abort();
    this.dismissApprovals();
    this.controller = null;
    const last = this.messages.at(-1);
    if (last?.streaming) {
      this.patchLast({ streaming: false, content: (last.content + '\n' + this.t('agent.stoppedHint')).trim(), isError: true });
      this.status = 'idle';
      this.persistHistory();
    }
  }

  get canRetry() {
    const user = this.messages.at(-2);
    return this.isConfigured && this.status !== 'thinking' && !this.editing && !this.messages.at(-1)?.editing
      && user?.role === 'user' && (!user.hadImages || (!!user.images?.length && modelSupportsVision(this.apiConfig.model)
        && user.imageEndpoint === this.apiConfig.baseURL));
  }

  async retry(parentId: string | null) {
    if (!this.canRetry || this.messages.at(-2)?.id !== parentId) return;
    this.messages.pop();
    await this.generate();
  }

  async sendMessage(text: string, images: string[]) {
    if (this.status === 'thinking' || !this.isConfigured || (!text.trim() && !images.length)) return;
    if (images.length && !modelSupportsVision(this.apiConfig.model)) return;
    this.messages.push({
      id: nextMsgId(), timestamp: Date.now(), role: 'user', content: text.trim(),
      ...(images.length ? { images, hadImages: true, imageEndpoint: this.apiConfig.baseURL } : {}),
    });
    await this.generate();
  }

  private async generate() {
    const { editing, lastMessages, apiConfig } = this;
    this.controller = new AbortController();
    const { signal } = this.controller;
    this.status = 'thinking';
    this.messages.push({
      role: 'assistant', content: '', streaming: true, editing, id: nextMsgId(), timestamp: Date.now(),
    });
    this.messages = this.messages.slice(-MAX_HISTORY);
    const update = (fn: (msg: AgentMessage) => Partial<AgentMessage>) => {
      if (signal.aborted) return;
      runInAction(() => this.patchLast(fn(this.messages.at(-1)!)));
    };

    try {
      const { runAgentLoopStream } = await import('../utils/agentLoop');
      signal.throwIfAborted();
      const result = await runAgentLoopStream({
        apiConfig, editing, messages: lastMessages, signal,
        onApproval: (id, name, args) => new Promise<boolean>(decide => {
          if (signal.aborted) return decide(false);
          runInAction(() => this.approvals.push({ id, name, args, decide }));
        }),
        onSummary: delta => update(m => ({ summary: (m.summary ?? '') + delta })),
        onTextDelta: delta => update(m => ({ content: m.content + delta })),
        onSources: hits => update(m => {
          const sources = [...(m.sources ?? [])];
          for (const hit of hits) {
            if (!sources.some(s => s.url === hit.url && s.snippet === hit.snippet)) sources.push(hit);
          }
          return { sources };
        }),
        onToolCallStart: (toolCallId, toolName, toolInput) => update(m => ({
          toolCalls: [...(m.toolCalls ?? []), { toolCallId, toolName, toolInput, toolResult: null }],
        })),
        onToolCallResult: (id, toolResult) => update(m => ({
          toolCalls: m.toolCalls?.map(tc => tc.toolCallId === id ? { ...tc, toolResult } : tc),
        })),
      });
      if (result.missingEvidence) update(() => ({ content: this.t('agent.noEvidence'), isError: true }));
      else if (result.incomplete) update(m => ({ content: m.content + '\n' + this.t('agent.errorRequestIncomplete'), isError: true }));
      else if (!this.messages.at(-1)?.content.trim()) update(() => ({ content: this.t('agent.errorEmptyResponse'), isError: true }));
    } catch (error) {
      if (signal.aborted) return;
      const safe = requestError(error, apiConfig.apiKey);
      update(m => ({ content: (m.content + '\n' + this.t('agent.errorRequestFailed') + safe).trim(), isError: true }));
    } finally {
      if (!signal.aborted) runInAction(() => {
        this.dismissApprovals();
        this.controller = null;
        this.patchLast({ streaming: false });
        this.status = this.messages.at(-1)?.isError ? 'error' : 'idle';
        this.persistHistory();
      });
    }
  }

  private persistHistory() {
    try {
      // Keep text and citations. Never persist screenshots, endpoint details, or large tool payloads.
      const slim = this.messages.map(({ role, content, timestamp, isError, editing, hadImages, sources }) =>
        ({ role, content, timestamp, isError, editing, hadImages, sources: sources?.slice(0, 12) }));
      localStorage.setItem(HISTORY_KEY, JSON.stringify(slim));
    } catch { /* storage limit */ }
  }

  private loadHistory() {
    try {
      const arr: AgentMessage[] = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      this.messages = arr.slice(-MAX_HISTORY).filter(m => typeof m.content === 'string').map(m => ({
        ...m, id: nextMsgId(), streaming: false, images: undefined,
      }));
    } catch { /* invalid history */ }
  }
}

export const agentStore = new AgentStore();
