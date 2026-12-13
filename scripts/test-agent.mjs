// node scripts/test-agent.mjs [--live-wiki]
// Model traffic is always intercepted, including when the official wikis are live.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const live = process.argv.includes('--live-wiki');
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
page.setDefaultTimeout(12000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const requests = [];
const wikiRequests = [];
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEUlEQVQImWOY2q78H4QZYAwATxYI+VGHMpcAAAAASUVORK5CYII=';
const fakePages = {
  '重要细节': '<h3>醉酒与中毒</h3><p>醉酒或中毒 test-rule-result</p>',
  '数学家': '<h2>角色能力</h2><p>test-mathematician</p>',
  '酒鬼': '<h2>角色能力</h2><p>test-drunk</p>',
  '相克规则': '<h2>相克规则列表</h2><p>数学家与酒鬼：test-pair</p><p>数学家与疯子：unrelated</p>',
  'Djinn': '<h2>Townsfolk</h2><ul><li>Mathematician / Drunk: test-pair</li></ul>',
  'Imp': '<h2>Summary</h2><p>test-imp</p>',
  'Rules Explanation': '<p>Important: unrelated</p>',
  '夜晚行动顺序一览': '<h2>首个夜晚</h2><p>小怪宝：test-first</p><h2>其他夜晚</h2><p>半兽人：test-other</p>',
};
const providers = {
  'api.deepseek.com': 'deepseek', 'api.openai.com': 'openai',
  'api.anthropic.com': 'anthropic', 'generativelanguage.googleapis.com': 'gemini',
};
let mode = 'reply';
function stream(provider) {
  const text = 'Hello from ' + provider;
  const sse = item => 'data: ' + JSON.stringify(item) + '\n\n';
  if (provider === 'anthropic') return [
    { type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant', content: [], model: 'claude-sonnet-5-5', usage: { input_tokens: 5, output_tokens: 0 } } },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } },
    { type: 'message_stop' },
  ].map(sse).join('');
  if (provider === 'openai') return [
    { type: 'response.output_item.added', output_index: 0, item: { type: 'message', id: 'msg_1', role: 'assistant', content: [] } },
    { type: 'response.output_text.delta', item_id: 'msg_1', output_index: 0, content_index: 0, delta: text },
    { type: 'response.output_item.done', output_index: 0, item: { type: 'message', id: 'msg_1', role: 'assistant', content: [{ type: 'output_text', text, annotations: [] }] } },
    { type: 'response.completed', response: { id: 'resp_1', model: 'gpt-6.1-terra', created_at: 1, status: 'completed', usage: { input_tokens: 5, output_tokens: 1 } } },
  ].map(sse).join('');
  if (provider === 'gemini') return sse({ candidates: [{ content: { role: 'model', parts: [{ text: "Test public summary", thought: true }, { text }] }, finishReason: 'STOP' }] });
  const tool = mode === 'tool' || mode === 'write';
  const delta = tool ? { tool_calls: [{ index: 0, id: 'call_1', type: 'function',
    function: mode === 'write' ? { name: 'update_title_info', arguments: '{"title":"雾镇"}' } : { name: 'search_knowledge', arguments: '{"query":"醉酒或中毒"}' } }] } : { content: text };
  if (tool) mode = 'reply';
  return sse({ choices: [{ index: 0, delta, finish_reason: null }] })
    + sse({ choices: [{ index: 0, delta: {}, finish_reason: tool ? 'tool_calls' : 'stop' }] }) + 'data: [DONE]\n\n';
}
await page.route('https://**/*', async route => {
  const req = route.request();
  const url = new URL(req.url());
  if (['clocktower-wiki.gstonegames.com', 'wiki.bloodontheclocktower.com'].includes(url.hostname) && url.pathname === '/api.php') {
    wikiRequests.push(req.url());
    if (live) return route.continue();
    const title = url.searchParams.get('page');
    return route.fulfill({ json: { parse: { title, revid: 1729, text: fakePages[title] ?? '<p />' } } });
  }
  const provider = providers[url.hostname];
  if (!provider) return route.abort();
  const body = req.postDataJSON();
  requests.push({ url, provider, headers: req.headers(), body });
  if (mode === 'error') return route.fulfill({ status: 401, json: { error: { message: 'Invalid fake-key-' + provider } } });
  if (mode === 'slow') await new Promise(resolve => setTimeout(resolve, 1500));
  return route.fulfill({ contentType: 'text/event-stream', body: stream(provider) });
});
const button = name => page.getByRole('button', { name, exact: true });
const input = page.locator('.st-compose textarea:not([aria-hidden])').first();
const last = page.locator('.st-reply').last();
async function waitReply(expected) {
  await page.waitForFunction(count => document.querySelectorAll('.st-reply').length > count
    && !document.querySelector('.st-running'), expected);
  assert.match(await last.innerText(), /Hello from/);
}
async function send(text) {
  const count = await page.locator('.st-reply').count();
  await input.fill(text);
  await button('发送').click();
  await waitReply(count);
}
async function attach(method) {
  await input.evaluate((el, [method, data]) => {
    const file = new File([Uint8Array.from(atob(data), c => c.charCodeAt(0))], 'screen.png', { type: 'image/png' });
    const dt = new DataTransfer();
    dt.items.add(file);
    const opts = { bubbles: true, cancelable: true };
    el.dispatchEvent(method === 'paste' ? new ClipboardEvent(method, { ...opts, clipboardData: dt })
      : new DragEvent(method, { ...opts, dataTransfer: dt }));
  }, [method, png]);
}

try {
  // Exercise dictation without microphone access or browser speech services.
  await page.addInitScript(() => {
    window.SpeechRecognition = class extends EventTarget {
      start() {
        setTimeout(() => {
          this.dispatchEvent(new Event('start'));
          const result = Object.assign([{ transcript: '你好', confidence: 1 }], { isFinal: true });
          this.dispatchEvent(Object.assign(new Event('result'), { resultIndex: 0, results: [result] }));
          this.stop();
        }, 20);
      }
      stop() { this.dispatchEvent(new Event('end')); }
      abort() { this.stop(); }
    };
    window.webkitSpeechRecognition = window.SpeechRecognition;
  });
  await page.goto(server.resolvedUrls.local[0] + '?lang=cn', { waitUntil: 'domcontentloaded' });
  await button('AI 说书人').click();
  await input.waitFor();
  await button('语音输入').click();
  await page.waitForFunction(() => document.querySelector('.st-compose textarea').value.includes('你好'));
  await page.locator('.st-prompts button').first().click();
  assert.match(await input.inputValue(), /醉酒或中毒/);
  await input.fill('');
  const icons = await page.evaluate(async () => {
    const { identifyIcons } = await import('/src/utils/agentVision.ts');
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 440;
    const ctx = canvas.getContext('2d');
    const files = ['townsfolk/fortune_teller','minion/poisoner','townsfolk/washerwoman','demon/imp','outsider/drunk','townsfolk/chef'];
    for (const [n,file] of files.entries()) {
      const img = new Image();
      img.src = '/imgs/icons/' + file + '.png';
      await img.decode();
      ctx.drawImage(img, (n % 3)*240 + 18, Math.floor(n/3)*220 + 8, 205, 205);
    }
    return (await identifyIcons(canvas.toDataURL(), 'cn')).map(r => r.name);
  });
  assert.deepEqual(icons,['占卜师','投毒者','洗衣妇','小恶魔','酒鬼','厨师']);
  const resized = await page.evaluate(async () => {
    const { imageAdapter } = await import('/src/components/Agent/imageAttachment.ts');
    const canvas = document.createElement('canvas');
    canvas.width = 4800;
    canvas.height = 960;
    const blob = await new Promise(resolve => canvas.toBlob(resolve));
    const adapter = imageAdapter(() => {});
    const item = await adapter.add({ file: new File([blob], 'poster.png', { type: 'image/png' }) });
    const image = await createImageBitmap(item.file);
    return [image.width, image.height, item.file.type];
  });
  assert.deepEqual(resized, [2560, 512, 'image/jpeg']);
  const legacy = await page.evaluate(async () => {
    const { getProviderConfig } = await import('/src/utils/agentApiConfig.ts');
    const key = 'botc-agent-provider-gemini';
    localStorage.setItem(key, JSON.stringify({ apiKey: 'test', baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/', model: 'gemini-3.1-pro-preview' }));
    const cfg = getProviderConfig('gemini');
    localStorage.removeItem(key);
    return [cfg.baseURL, cfg.model, cfg.apiKey];
  });
  assert.deepEqual(legacy, ['https://generativelanguage.googleapis.com/v1beta', 'gemini-4-hydrogen', 'test']);
  const lookup = await page.evaluate(async () => {
    const k = await import('/src/utils/agentKnowledge.ts');
    const queries = ['醉酒或中毒时，信息一定是错的吗？','数学家和酒鬼的相克规则', 'What is the Imp?', '小怪宝和半兽人首夜和其他夜的夜序'];
    return Promise.all(queries.map(async q => (await k.searchKnowledge(q)).map(s => [s.title, s.section, s.snippet.slice(0, 10), k.isWikiSource(s)])));
  });
  assert.equal(lookup[0][0][0], '重要细节');
  assert.ok(lookup[1].some(([title,, text]) => title === '相克规则' && text.includes('数学家与酒鬼')));
  assert.ok(lookup[1].some(([title]) => title === 'Djinn'));
  assert.equal(lookup[2][0][0], 'Imp');
  assert.ok(lookup[3].some(([, s]) => s.includes('首个夜晚')));
  assert.ok(lookup[3].some(([, s]) => s.includes('其他夜晚')));
  assert.ok(lookup.flat().every(hit => hit[3]));
  if (!live) assert.equal(lookup[2].length, 1);
  console.log('Wiki checks passed', live ? '(live)' : '(fixtures)');

  for (const [provider, label] of Object.entries({ deepseek: 'DeepSeek', anthropic: 'Claude', openai: 'OpenAI', gemini: 'Gemini' })) {
    await page.locator('.st-header [aria-label="API 配置"]').click();
    const settings = page.getByRole('dialog', { name: 'API 配置' });
    await settings.getByRole('button', { name: label, exact: true }).click();
    await settings.getByLabel('API Key', { exact: true }).fill(' fake-key-' + provider + ' ');
    await button('测试连接').click();
    await settings.getByText('连接成功').waitFor();
    assert.ok(!JSON.stringify(requests.at(-1).body).includes('醉酒'));
    await button('保存并使用').click();
    await settings.waitFor({ state: 'hidden' });
    await attach('paste');
    await attach('drop');
    await page.locator('.st-thumb').nth(1).waitFor();
    if (provider === 'deepseek') {
      await page.locator('.st-model').click();
      await page.getByRole('menuitemradio', { name: /Pro/ }).click();
      assert.ok(await button('发送').isDisabled());
      await page.locator('.st-model').click();
      await page.getByRole('menuitemradio', { name: /Flash/ }).click();
    }
    await send('醉酒或中毒时，信息一定是错的吗？');
    const { body, headers, url } = requests.at(-1);
    assert.equal(requests.at(-1).provider, provider);
    assert.ok(JSON.stringify(body).includes('oldid='));
    assert.ok(!JSON.stringify(body).includes('update_character'));
    assert.equal(JSON.stringify(body).split(png).length, 3, 'only the current batch of two screenshots');
    assert.equal(await page.locator('.st-user').last().locator('img').count(), 2);
    assert.ok(await last.locator('.st-sources a').count());
    const key = 'fake-key-' + provider;
    switch (provider) {
      case 'openai':
        assert.equal(url.pathname, '/v1/responses');
        assert.equal(headers.authorization, 'Bearer ' + key);
        assert.equal(body.store, false);
        assert.ok(body.tools.every(tool => tool.strict === false));
        assert.ok(body.input.at(-1).content.some(p => p.type === 'input_image'));
        break;
      case 'anthropic':
        assert.equal(url.pathname, '/v1/messages');
        assert.equal(headers['x-api-key'], key);
        assert.equal(headers['anthropic-dangerous-direct-browser-access'], 'true');
        assert.ok(body.messages.at(-1).content.some(p => p.type === 'image' && p.source.media_type === 'image/png'));
        break;
      case 'gemini':
        assert.ok(body.generationConfig.thinkingConfig.includeThoughts);
        await last.getByText('推理摘要').click();
        await last.getByText('Test public summary').waitFor();
        assert.match(url.pathname, /^\/v1beta\/models\/gemini-4-hydrogen:streamGenerateContent/);
        assert.equal(headers['x-goog-api-key'], key);
        assert.ok(body.contents.at(-1).parts.some(p => p.inlineData?.mimeType === 'image/png'));
        break;
      case 'deepseek':
        assert.equal(url.pathname, '/chat/completions');
        assert.equal(headers.authorization, 'Bearer ' + key);
        assert.ok(body.messages.at(-1).content.some(p => p.type === 'image_url'));
        break;
    }
    console.log(provider, 'stream, key, vision and sources passed');
  }

  await page.locator('.st-header [aria-label="API 配置"]').click();
  await button('DeepSeek').click();
  await button('保存并使用').click();
  mode = 'tool';
  await send('你好');
  const followup = requests.at(-1).body;
  assert.equal(followup.messages.at(-1).role, 'tool');
  assert.ok(!JSON.stringify(followup).includes(png), 'no cross-provider image replay');
  await last.locator('.st-sources').waitFor();
  await button('编辑').click();
  await send('你好');
  assert.ok(JSON.stringify(requests.at(-1).body).includes('update_character'));
  const title = () => page.evaluate(async () => (await import('/src/stores/ScriptStore.ts')).scriptStore.script?.title);
  const original = await title();
  assert.ok(original);
  for (const decision of ['停止生成', '拒绝', '允许修改']) {
    mode = 'write';
    await input.fill('把剧本改名为雾镇');
    await button('发送').click();
    await last.locator('.st-approval').waitFor();
    assert.equal(await title(), original);
    await button(decision).click();
    await last.getByText(decision === '停止生成' ? /已停止生成/ : /Hello from deepseek/).waitFor();
    assert.equal(await title(), decision === '允许修改' ? '雾镇' : original);
  }
  const requestCount = requests.length;
  await input.fill('删掉第2夜的送葬者，把第4夜的思灵者改成数学家，其余不要动。');
  await button('发送').click();
  await last.getByText(/这次没有修改/).waitFor();
  assert.equal(requests.length, requestCount);
  const editor = await page.evaluate(async () => {
    const { ALL_TOOLS: tools } = await import('/src/utils/agentTools/index.ts');
    const { scriptStore: store } = await import('/src/stores/ScriptStore.ts');
    const { uiConfigStore: ui } = await import('/src/stores/UIConfigStore.ts');
    const run = (name, input) => tools[name].execute(input, {});
    const layout = await run('get_ui_config', { section: 'layout' });
    const result = await run('set_ui_config', { section: 'layout', updates: { a4ExportScale: 60, enableTwoPageMode: true } });
    const bad = await run('set_ui_config', { section: 'layout', updates: { a4ExportScale: 5, unknownKey: 99 } });
    const settings = [ui.config.a4ExportScale, ui.config.enableTwoPageMode, ui.config.enableStorytellerNightOrderSheet === layout.enableStorytellerNightOrderSheet];
    const guide = await run('get_editor_guide', {});
    const before = store.script.characters.townsfolk.map(c => c.name);
    const after = await run('replace_character', { old_id: 'noble', new_id: 'washerwoman' });
    const sameTeam = store.script.characters.townsfolk.map(c => c.name);
    return { before, sameTeam, after, saved: store.originalJson.includes('washerwoman'), settings,
      error: !!bad.error, updated: result.updated, guide: guide.settingsPath };
  });
  assert.deepEqual(editor.guide, ['PDF导出设置','UI 设置','页面布局']);
  assert.deepEqual(editor.settings, [60,true,true]);
  assert.ok(editor.error && editor.saved);
  assert.deepEqual(editor.updated, { a4ExportScale:60, enableTwoPageMode:true });
  assert.equal(editor.after.added, '洗衣妇');
  assert.deepEqual(editor.sameTeam, editor.before.map(name => name === '贵族' ? '洗衣妇' : name));
  console.log('Editor guide, layout validation, numbered nights, same-team position and JSON passed');
  await button('问答').click();
  await input.fill('zzzunknownzz');
  await button('发送').click();
  await page.getByText(/未能从官方百科/).waitFor();
  mode = 'error';
  await input.fill('你好');
  await button('发送').click();
  await page.getByText(/Invalid/).waitFor();
  assert.ok(!(await last.innerText()).includes('fake-key'));
  mode = 'reply';
  await last.getByRole('button', { name: '重新回答' }).click();
  await last.getByText(/Hello from deepseek/).waitFor();
  await last.getByRole('button', {name:'上一条回答'}).click();
  await last.getByText(/Invalid/).waitFor();
  await last.getByRole('button', {name:'下一条回答'}).click();
  await last.getByText(/Hello from deepseek/).waitFor();
  mode = 'slow';
  await input.fill('你好');
  await input.press('Enter');
  await button('停止生成').click();
  await last.getByText(/已停止生成/).waitFor();
  const history = await page.evaluate(() => localStorage.getItem('botc-agent-history'));
  assert.ok(!history.includes(png) && !history.includes('fake-key'));
  await page.setViewportSize({ width: 360, height: 700 });
  await page.waitForTimeout(300);
  assert.ok(await page.locator('.st-panel').evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight));
  await button('清空对话').click();
  await page.getByRole('dialog', { name: '清空本机的对话记录？' }).getByRole('button', { name: '清空对话' }).click();
  await page.locator('.st-welcome').waitFor();
  assert.ok(wikiRequests.every(url => !decodeURIComponent(url).includes('zzzunknownzz')));
  assert.deepEqual(errors, []);
  console.log('Tools, unsupported evidence, errors, retry, cancel, history and mobile layout passed');
} finally {
  await browser.close();
  await server.close();
}
