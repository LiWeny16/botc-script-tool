// ══ Knowledge Base — Lazy-Loaded ══
// Only map.md is statically imported (small, needed for system prompt).
// All other knowledge files use dynamic import() → Vite auto code-splits.
// Files are loaded on first agent interaction, not at app startup.

import knowledgeMap from '../../knowledge/botc/map.md?raw';
import { LANGUAGE_LABELS, type Language } from './languages';

// ── Lazy File Registry ──

interface KnowledgeSection {
  file: string;
  title: string;
  content: string;
  /** Priority: 3=critical, 2=high, 1=medium, 0=low */
  priority: number;
}

type LazyLoader = () => Promise<{ default: string }>;

/** All knowledge files with priority metadata. Each has a lazy loader for dynamic import. */
const FILE_REGISTRY: Record<string, { loader: LazyLoader; priority: number; description: string }> = {
  'core-rules': {
    loader: () => import('../../knowledge/botc/core-rules.md?raw'),
    priority: 3,
    description: '核心规则模型 — 角色类型、昼夜循环、胜负条件、信息完整性',
  },
  'mechanics-ontology': {
    loader: () => import('../../knowledge/botc/mechanics-ontology.md?raw'),
    priority: 3,
    description: '机制本体论 — 状态标签、功能分类、交互风险等级',
  },
  'script-design': {
    loader: () => import('../../knowledge/botc/script-design.md?raw'),
    priority: 2,
    description: '剧本设计启发法 — 六轴平衡、信息经济、伪装空间、复杂度预算',
  },
  'ai-generation-playbook': {
    loader: () => import('../../knowledge/botc/ai-generation-playbook.md?raw'),
    priority: 2,
    description: 'AI 生成工作流 — 从 brief 到最终产出的完整流程',
  },
  'sources': {
    loader: () => import('../../knowledge/botc/sources.md?raw'),
    priority: 1,
    description: '来源政策 — 数据来源、归属、法律边界',
  },
  'data-contract': {
    loader: () => import('../../knowledge/botc/data-contract.md?raw'),
    priority: 1,
    description: '数据契约 — 知识库与代码的结构化数据映射',
  },
  'rules-reference': {
    loader: () => import('../../knowledge/botc/rules-reference.md?raw'),
    priority: 3,
    description: '规则参考 — 设置、昼夜阶段、角色能力规则、状态、隐性规则、术语表',
  },
  'storyteller-guide': {
    loader: () => import('../../knowledge/botc/storyteller-guide.md?raw'),
    priority: 2,
    description: '说书人指南 — 操作技巧、趣味建议、可以但不建议(YBD)清单',
  },
  'rules-changelog': {
    loader: () => import('../../knowledge/botc/rules-changelog.md?raw'),
    priority: 1,
    description: '规则变动日志 — 角色能力调整、相克规则更新、华灯初上变动',
  },
  'readme': {
    loader: () => import('../../knowledge/botc/README.md?raw'),
    priority: 0,
    description: '知识库概述 — 用途、阅读顺序、非目标',
  },
};

// ── Load State ──

const loadedFiles = new Map<string, string>();
const SECTION_CACHE: KnowledgeSection[] = [];
let allLoaded = false;

/** Check if all files have been loaded */
export function isKnowledgeLoaded(): boolean {
  return allLoaded;
}

/** Get list of registered files with metadata */
export function getKnowledgeFileList(): Array<{ name: string; priority: number; description: string; loaded: boolean }> {
  return Object.entries(FILE_REGISTRY).map(([name, { priority, description }]) => ({
    name,
    priority,
    description,
    loaded: loadedFiles.has(name),
  }));
}

/** Load a single file by name. Returns the raw content. */
async function loadFile(name: string): Promise<string> {
  if (loadedFiles.has(name)) return loadedFiles.get(name)!;

  const entry = FILE_REGISTRY[name];
  if (!entry) throw new Error(`Unknown knowledge file: ${name}`);

  const mod = await entry.loader();
  const raw = mod.default;
  loadedFiles.set(name, raw);
  return raw;
}

/** Load all registered knowledge files in parallel. Idempotent — skips already loaded. */
async function ensureAllLoaded(): Promise<void> {
  if (allLoaded) return;

  const pending = Object.keys(FILE_REGISTRY).map(name => loadFile(name));
  await Promise.all(pending);
  allLoaded = true;
}

// ── Section Parsing ──

function parseSections(): KnowledgeSection[] {
  if (SECTION_CACHE.length > 0) return SECTION_CACHE;

  for (const [name, { priority }] of Object.entries(FILE_REGISTRY)) {
    const raw = loadedFiles.get(name);
    if (!raw) continue; // Not loaded yet — skip

    const sections = raw.split(/^## /m).filter(Boolean);
    const docTitle = sections[0]?.split('\n')[0]?.replace(/^# /, '') || name;

    for (const sec of sections) {
      const lines = sec.split('\n');
      const secTitle = lines[0]?.trim() || '';
      const secContent = lines.slice(1).join('\n').trim();
      if (secContent.length > 10) {
        SECTION_CACHE.push({ file: name, title: secTitle, content: secContent, priority });
      }
    }

    // Top-level intro (before first ##)
    const introMatch = raw.match(/^#[^\n]*\n\n([\s\S]*?)(?=^## |\n## )/m);
    if (introMatch?.[1]?.trim()) {
      SECTION_CACHE.push({ file: name, title: docTitle, content: introMatch[1].trim(), priority });
    }
  }

  return SECTION_CACHE;
}

// ── BM25-inspired Search ──

const K1 = 1.5;
const B = 0.75;

function getAvgSectionLength(sections: KnowledgeSection[]): number {
  if (sections.length === 0) return 1;
  return sections.reduce((sum, s) => sum + s.content.length, 0) / sections.length;
}

/**
 * Search knowledge base with BM25-inspired ranking + priority boosting.
 * Triggers lazy loading on first call.
 */
export async function searchKnowledge(
  query: string,
  limit = 5,
): Promise<Array<{ title: string; file: string; snippet: string; priority: number }>> {
  await ensureAllLoaded();
  const sections = parseSections();
  const keywords = query.toLowerCase().split(/\s+/).filter(k => k.length > 1);
  if (keywords.length === 0) return [];

  const avgLen = getAvgSectionLength(sections);
  const N = sections.length;

  const scored = sections.map(sec => {
    const text = (sec.title + ' ' + sec.content).toLowerCase();
    const titleLower = sec.title.toLowerCase();
    const docLen = sec.content.length;

    let score = 0;
    for (const kw of keywords) {
      const tf = text.split(kw).length - 1;
      if (tf === 0) continue;

      const df = sections.filter(s =>
        (s.title + ' ' + s.content).toLowerCase().includes(kw),
      ).length;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));

      const numerator = tf * (K1 + 1);
      const denominator = tf + K1 * (1 - B + B * (docLen / avgLen));
      const termScore = idf * (numerator / denominator);

      const titleBoost = titleLower.includes(kw) ? 2.0 : 1.0;
      const priorityBoost = 1 + sec.priority * 0.5;

      score += termScore * titleBoost * priorityBoost;
    }

    return { ...sec, score };
  });

  return scored
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(s => ({
      title: s.title,
      file: s.file,
      snippet: s.content.slice(0, 600) + (s.content.length > 600 ? '...' : ''),
      priority: s.priority,
    }));
}

// ── Topic Retrieval ──

function formatTopic(sec: KnowledgeSection): string {
  let out = `## ${sec.title}\n*来源: ${sec.file} | 优先级: ${'⭐'.repeat(sec.priority + 1)}*\n\n${sec.content}`;
  if (out.length > 3000) out = out.slice(0, 3000) + '...[truncated]';
  return out;
}

/**
 * Get full content of a knowledge topic by title, section name, or file name.
 * Triggers lazy loading on first call.
 */
export async function getKnowledgeTopic(topic: string): Promise<string | null> {
  await ensureAllLoaded();
  const sections = parseSections();
  const lower = topic.toLowerCase();

  // Exact title match
  const exact = sections.find(s => s.title.toLowerCase() === lower);
  if (exact) return formatTopic(exact);

  // Substring match in title
  const match = sections.find(s =>
    s.title.toLowerCase().includes(lower) || lower.includes(s.title.toLowerCase()),
  );
  if (match) return formatTopic(match);

  // File name match → all sections from that file
  const fileSections = sections.filter(s =>
    s.file.toLowerCase() === lower || s.file.toLowerCase().includes(lower),
  );
  if (fileSections.length > 0) {
    return fileSections.map(formatTopic).join('\n\n---\n\n');
  }

  return null;
}

// ── System Prompts (uses statically-loaded map.md only) ──

/** Extract document catalog from map.md for the system prompt */
function getMapSummary(): string {
  const docDirMatch = knowledgeMap.match(/## 文档目录\n\n([\s\S]*?)(?=\n## 官方百科|\n## Agent|\n## 来源)/);
  if (docDirMatch) {
    const cleaned = docDirMatch[1]
      .replace(/^- \*\*路径\*\*:.*$/gm, '')
      .replace(/^- \*\*大小\*\*:.*$/gm, '')
      .replace(/^- \*\*官方来源\*\*:.*$/gm, '')
      .replace(/^- \*\*官方百科对应页\*\*:[\s\S]*?(?=^### |\n\n|$)/gm, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    return `[KNOWLEDGE MAP — use search_knowledge / get_knowledge_topic to explore]\n${cleaned.slice(0, 1200)}`;
  }
  return '';
}

function replyLanguageInstruction(language: Language): string {
  return `The interface language is ${LANGUAGE_LABELS[language]}. Use it for all user-facing replies, including confirmations after tool calls, unless the user explicitly requests another language. Examples and tool output may use other languages. Preserve user-authored content and tool identifiers.`;
}

/** Ultra-compact system prompt — only essentials, ~700 tokens */
export function getSystemPrompt(language: Language): string {
  return `You are the Blood on the Clocktower script editor's AI Storyteller. A standard script has 13 Townsfolk, 4 Outsiders, 4 Minions and 4 Demons. Good wins by executing the Demon.

Always verify character names and aliases with search_characters before answering or making edits. Use the returned ID and name. Never infer identity from memory. For rules, mechanics and setup, consult search_knowledge or get_knowledge_topic first. If confidence is below 90%, explain the uncertainty and suggest checking the official rules. Ask a clarifying question before acting on an ambiguous request.

Examples:
- Asked about the night order of 小怪宝 and 半兽人: search both names. Verify the returned IDs (lilmonsta and lycanthrope) and compare their firstNight and otherNight values separately.
- "Add an FT": search_characters({query:"FT"}), then add_character with the verified fortuneteller ID.
- "What is Pukka?": verify the character and answer using its ability field.
- To create a jinx, verify both characters, then call add_custom_jinx with their IDs and the user's reason. To rename a character, verify the original, then use update_character with the requested name. For a new script title, pass the user's title to update_title_info.

Tools:
- Character lookup: search_characters (includes aliases and pinyin), get_character_detail. Edits: update_character, add_character, remove_character, replace_character, reorder_characters.
- Script: get_script_summary, get_script_json, update_title_info (title, author, player count or title image), import_json, export_json.
- Jinxes: get_jinx_info, list_jinx, add_custom_jinx, remove_custom_jinx, update_jinx.
- Night order: get_night_order, update_night_order. Special rules: add_special_rule, edit_special_rule, remove_special_rule. Second page: manage_second_page.
- Settings and themes: get_config, set_config, set_theme, get_ui_config, set_ui_config, reset_ui_config.

Answer greetings and questions about your capabilities directly. For a straightforward edit, call the tool directly and then briefly confirm what changed and why. Use compact English character IDs such as "fortuneteller" and "lilmonsta"; accept translated names and aliases. Use the name field to confirm identity. Label homebrew and unofficial suggestions, mention applicable official jinxes and never claim official status. Format replies in Markdown.

${replyLanguageInstruction(language)}`;
}

/** Compact system prompt for session compaction / tight context */
export function getCompactSystemPrompt(language: Language): string {
  return `${replyLanguageInstruction(language)}

BOTC assistant. 13/4/4/4. Good wins by executing Demon.
CRITICAL: ANY character name → search_characters first (training data may be wrong). Never guess character identity.
Rules: NO rule/mechanic guess — use search_knowledge. 90% confidence. Ask back if unclear.
Edit tools: update_character, update_title_info, add/remove/replace_character, reorder_characters.
Jinx: add_custom_jinx, remove_custom_jinx, update_jinx, list_jinx, get_jinx_info.
Special rules: add/edit/remove_special_rule. Second page: manage_second_page.
UI: get/set_ui_config (fonts/backgrounds/card/theme), set_theme, reset_ui_config.`;
}

/** Pre-warm: load all knowledge files in background. Call when Agent dialog opens. */
export function preloadKnowledge(): void {
  const entries = Object.entries(FILE_REGISTRY);
  Promise.all(entries.map(([, entry]) => entry.loader())).then(mods => {
    for (let i = 0; i < entries.length; i++) {
      const [name] = entries[i];
      if (!loadedFiles.has(name)) {
        loadedFiles.set(name, mods[i].default);
      }
    }
    allLoaded = true;
  }).catch(() => { /* silent — will retry on first search */ });
}
