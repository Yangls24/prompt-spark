/** Real Chromium + CDP + local simulated API. Does not touch the user's Codex. */
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, readFile, writeFile, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { runCompanion } from '../desktop/companion.mjs';

const playwrightPath = process.env.PROMPT_SPARK_PLAYWRIGHT || 'E:/CodexTools/Apps/NodeGlobal/node_modules/playwright/index.mjs';
const { chromium } = await import(pathToFileURL(playwrightPath).href);
const scratch = await mkdtemp(path.join(tmpdir(), 'prompt-spark-desktop-'));
const results = [], requests = [];
let responseMode = 'normal';
const original = '帮我写一份项目周报，说明进展、问题和下周计划。';
const enhanced = '请基于我提供的项目信息撰写周报，包含本周进展、遇到的问题和下周计划。缺失的信息用明确占位符标注，不编造项目事实。';
const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Prompt Spark · 桌面辅助兼容性测试</title><style>
body{background:#f7f8f3;color:#30392a;font:15px/1.8 "Segoe UI","Microsoft YaHei",sans-serif;margin:0;padding:55px}main{max-width:780px;margin:0 auto}header{display:flex;align-items:center;gap:12px;color:#6c7e56;font-size:13px}h1{font-size:36px;line-height:1.5;font-weight:500;letter-spacing:-1px;margin:30px 0 10px}p{color:#8e9b7d;font-size:13px}.chat{height:240px;border:1px dashed #dbe2cd;border-radius:18px;padding:25px;background:#f1f4e9;margin:35px 0 28px}.composer-surface-chrome{border:1px solid #d9e2ca;background:white;border-radius:20px;padding:20px}.ProseMirror,textarea{min-height:80px;outline:none;width:100%;border:0;font:14px/1.8 inherit;color:#37472b;resize:vertical}.toolbar{display:flex;align-items:center;justify-content:flex-end;gap:9px}.toolbar button{border:0;cursor:pointer;border-radius:50%;width:34px;height:34px;background:#35452b;color:#fff;font-size:22px}.attachment{display:inline-block;border:1px solid #dce4cf;border-radius:8px;padding:3px 9px;font-size:11px;color:#899a72;margin-bottom:10px}footer{font-size:11px;color:#a6af99;margin-top:16px}
</style><main><header>✧ &nbsp; PROMPT SPARK <span style="margin-left:auto;font-size:10px">独立测试窗口 · 不是真实聊天</span></header><h1>一点灵感，<br>让表达更清楚。</h1><p>星光按钮 → 模型增强 → 预览 → 替换草稿 → 撤销</p><div class="chat">测试场景：中文草稿、多行内容、附件保留、输入变化保护。<br>这个窗口用于验证桌面辅助程序，不会发送聊天消息。</div><form class="composer-surface-chrome" data-testid="composer"><div class="attachment" data-attachment>附件保留测试.txt</div><div class="ProseMirror" contenteditable="true" role="textbox" aria-label="聊天输入框">${original}</div><div class="toolbar"><button type="submit" aria-label="发送消息">↑</button></div></form><footer>增强稿只会写入草稿，发送操作仍由你决定。</footer></main><script>
window.submitted=0;window.controlledValue='';document.querySelector('form').addEventListener('submit',e=>{e.preventDefault();window.submitted++});document.addEventListener('input',e=>{if(e.target.matches('.ProseMirror,textarea'))window.controlledValue=e.target.innerText??e.target.value});
</script><script type="importmap">${JSON.stringify({ imports: Object.fromEntries(['prosemirror-model', 'prosemirror-state', 'prosemirror-view', 'prosemirror-transform', 'prosemirror-history', 'orderedmap', 'rope-sequence'].map(name => [name, `/modules/${name}`])) })}</script><script type="module">
import {Schema} from 'prosemirror-model'; import {EditorState} from 'prosemirror-state'; import {EditorView} from 'prosemirror-view'; import {history} from 'prosemirror-history';
const schema = new Schema({nodes:{doc:{content:'block+'},paragraph:{content:'inline*',group:'block',parseDOM:[{tag:'p'}],toDOM:()=>['p',0]},text:{group:'inline'},reference:{group:'inline',inline:true,atom:true,attrs:{label:{}},toDOM:node=>['span',{contenteditable:'false'},node.attrs.label],parseDOM:[{tag:'span[contenteditable=false]',getAttrs:dom=>({label:dom.textContent})}]}}});
const makeDoc=text=>schema.node('doc',null,text.split('\\n').map(line=>schema.node('paragraph',null,line?schema.text(line):null)));
window.pmView=new EditorView({mount:document.querySelector('.ProseMirror')},{state:EditorState.create({schema,doc:makeDoc(${JSON.stringify(original)}),plugins:[history()]}),dispatchTransaction(tr){this.updateState(this.state.apply(tr));window.controlledValue=this.state.doc.textBetween(0,this.state.doc.content.size,'\\n')}});
window.setDraftText=text=>window.pmView.dispatch(window.pmView.state.tr.replaceWith(0,window.pmView.state.doc.content.size,makeDoc(text).content));
window.addReference=()=>window.pmView.dispatch(window.pmView.state.tr.replaceWith(0,window.pmView.state.doc.content.size,schema.node('paragraph',null,[schema.text('请检查 '),schema.node('reference',{label:'@source.ts'}),schema.text(' 的问题')])));
</script></html>`;
const server = http.createServer(async (request, response) => {
  const moduleName = request.url?.startsWith('/modules/') ? request.url.slice('/modules/'.length) : '';
  if (['prosemirror-model', 'prosemirror-state', 'prosemirror-view', 'prosemirror-transform', 'prosemirror-history', 'orderedmap', 'rope-sequence'].includes(moduleName)) {
    const source = await readFile(new URL(`../node_modules/${moduleName}/dist/index.js`, import.meta.url), 'utf8'); response.writeHead(200, { 'content-type': 'text/javascript' }); response.end(source); return;
  }
  if (request.url === '/v1/chat/completions') {
    let body = ''; for await (const chunk of request) body += chunk;
    requests.push(JSON.parse(body));
    if (responseMode === 'slow') await new Promise(resolve => setTimeout(resolve, 900));
    if (responseMode === 'error') { response.writeHead(401); response.end('provider secret must never reach UI'); return; }
    response.writeHead(200, { 'content-type': 'application/json' }); response.end(JSON.stringify({ choices: [{ message: { content: enhanced } }] })); return;
  }
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); response.end(html);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const executable = process.env.PROMPT_SPARK_CHROMIUM || (process.platform === 'win32' ? 'E:/CodexTools/Cache/PlaywrightBrowsers/chromium-1228/chrome-win64/chrome.exe' : undefined);
let context, daemon;
const abort = new AbortController();
try {
  const profile = path.join(scratch, 'profile');
  context = await chromium.launchPersistentContext(profile, { executablePath: executable, headless: true, viewport: { width: 1180, height: 900 }, args: ['--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1'] });
  const debugPort = Number((await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]);
  const page = context.pages()[0]; page.setDefaultTimeout(10000); await page.goto(origin); await page.waitForFunction(() => !!window.pmView);
  daemon = runCompanion({ port: debugPort, expectedPid: 1, binary: 'fixture-only', runtimeRoot: path.join(scratch, 'runtime'), fixtureOrigin: origin, verifyOwner: async () => {}, loadConfigImpl: async () => ({ apiKey: 'fake-test-key', baseUrl: `${origin}/v1`, model: 'simulated-model' }), signal: abort.signal });
  const button = page.locator('#prompt-spark-desktop-button').getByRole('button', { name: '增强提示词' });
  const panel = page.locator('#prompt-spark-desktop-panel');
  const editor = page.locator('.ProseMirror');
  const draft = () => editor.evaluate(el => el instanceof HTMLTextAreaElement ? el.value : window.pmView.state.doc.textBetween(0, window.pmView.state.doc.content.size, '\n'));
  const preview = panel.locator('.preview'), apply = panel.locator('.apply'), status = panel.locator('.status');
  const waitReady = async () => { await page.waitForFunction(() => { const root = document.querySelector('#prompt-spark-desktop-panel')?.shadowRoot; return root && !root.querySelector('.apply').disabled; }); };
  const open = async () => { await button.click(); await waitReady(); };
  async function check(name, fn) { await fn(); results.push(name); console.log(`PASS ${name}`); }
  await check('injection adds exactly one toolbar button and keeps sibling attachment', async () => {
    await button.waitFor(); assert.equal(await page.locator('#prompt-spark-desktop-button').count(), 1); assert.equal(await page.locator('[data-attachment]').count(), 1);
    assert.equal(await button.evaluate(el => el.getRootNode().host.parentElement.className), 'toolbar');
  });
  await check('Stop action and model controls reserve separate toolbar space at narrow widths', async () => {
    await page.locator('.toolbar').evaluate(toolbar => { const action = toolbar.querySelector('button'); action.type = 'button'; action.setAttribute('aria-label', '停止'); const model = document.createElement('button'); model.type = 'button'; model.className = 'model-control'; model.textContent = '6.1 Sol 高'; model.style.cssText = 'width:100px;flex-shrink:0;font-size:12px'; toolbar.insertBefore(model, toolbar.firstChild); });
    for (const width of [1180, 500, 390]) {
      await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(250);
      const own = await button.boundingBox(); assert.ok(own, 'Star remains visible during generation');
      for (const native of await page.locator('.toolbar > button').all()) {
        const other = await native.boundingBox(); assert.ok(own.x + own.width <= other.x + .5 || other.x + other.width <= own.x + .5 || own.y + own.height <= other.y + .5 || other.y + other.height <= own.y + .5, 'Star must not cover a native control');
      }
    }
    await page.setViewportSize({ width: 1180, height: 900 });
    await page.locator('.model-control').evaluate(el => el.remove());
    await page.locator('.toolbar > button').evaluate(el => { el.type = 'submit'; el.setAttribute('aria-label', '发送消息'); });
  });
  await check('missing primary action hides the star instead of floating over settings', async () => {
    await page.locator('.toolbar > button').evaluate(el => { el.type = 'button'; el.setAttribute('aria-label', '其他设置'); });
    await page.waitForTimeout(1100); assert.equal(await button.isVisible(), false);
    await page.locator('.toolbar > button').evaluate(el => { el.type = 'submit'; el.setAttribute('aria-label', '发送消息'); });
    await button.waitFor();
  });
  await check('real CDP binding calls API with only current draft and previews without sending', async () => {
    await open(); assert.equal(await preview.inputValue(), enhanced); assert.equal(await draft(), original);
    assert.equal(requests[0].messages.find(m => m.role === 'user').content, original); assert.equal(await page.evaluate(() => window.submitted), 0);
    const docs = fileURLToPath(new URL('../docs/', import.meta.url)); await mkdir(docs, { recursive: true });
    await page.screenshot({ path: path.join(docs, 'desktop-preview.png') });
  });
  await check('editable preview replaces a controlled contenteditable and custom undo restores original', async () => {
    await preview.fill(enhanced + '\n\n请保持简洁。'); await apply.click(); await page.waitForTimeout(220);
    assert.equal(await draft(), enhanced + '\n\n请保持简洁。', await status.innerText());
    assert.equal(await page.evaluate(() => window.controlledValue), enhanced + '\n\n请保持简洁。');
    await panel.locator('.undo').click(); await page.waitForTimeout(180); assert.equal(await draft(), original);
    assert.equal(await page.locator('[data-attachment]').count(), 1); assert.equal(await page.evaluate(() => window.submitted), 0);
  });
  await check('draft edits after preview block replacement', async () => {
    await open(); await editor.fill('用户刚刚写下的新内容'); await page.waitForTimeout(180); assert.equal(await apply.isDisabled(), true);
    assert.match(await status.innerText(), /变化/); await panel.locator('.close').click(); await editor.fill(original);
  });
  await check('late results cannot overwrite edits made during API request', async () => {
    responseMode = 'slow'; await button.click(); await page.waitForTimeout(100); await editor.fill('请求期间的新内容');
    await page.waitForTimeout(1050); assert.equal(await apply.isDisabled(), true); assert.equal(await draft(), '请求期间的新内容');
    await panel.locator('.close').click(); await editor.fill(original); responseMode = 'normal';
  });
  await check('undo refuses to overwrite subsequent user changes', async () => {
    await open(); await apply.click(); await page.waitForTimeout(160); await editor.fill('替换后的人工修改');
    await panel.locator('.undo').click(); assert.equal(await draft(), '替换后的人工修改');
    assert.match(await panel.locator('.toast span').innerText(), /停止撤销/); await editor.fill(original);
  });
  await check('route changes invalidate current preview', async () => {
    await open(); await page.evaluate(() => history.pushState({}, '', '/another-chat')); await page.waitForTimeout(1100);
    assert.equal(await apply.isDisabled(), true); await panel.locator('.close').click(); await page.evaluate(() => history.pushState({}, '', '/'));
  });
  await check('rich inline reference chips are not flattened or replaced', async () => {
    await page.evaluate(() => window.addReference());
    await button.click(); await page.waitForTimeout(450); assert.equal(await apply.isDisabled(), true); assert.match(await status.innerText(), /特殊格式/);
    assert.equal(await editor.locator('[contenteditable=false]').count(), 1); await panel.locator('.close').click(); await page.evaluate(text => window.setDraftText(text), original);
  });
  await check('same-route chat identity changes also invalidate a preview', async () => {
    await open(); await page.locator('[data-testid=composer]').evaluate(el => el.setAttribute('data-thread-id', 'another-thread'));
    await page.waitForTimeout(1100); assert.equal(await apply.isDisabled(), true); await panel.locator('.close').click();
    await page.locator('[data-testid=composer]').evaluate(el => el.removeAttribute('data-thread-id'));
  });
  await check('HTML-like prompt text is displayed as text and never executes', async () => {
    const hostile = '<img src=x onerror="window.promptWasExecuted=true"> 请写一份报告';
    await page.evaluate(text => window.setDraftText(text), hostile); await open();
    assert.equal(await panel.locator('.original').innerText(), hostile); assert.equal(await panel.locator('.original img').count(), 0);
    assert.equal(await page.evaluate(() => window.promptWasExecuted === true), false); await panel.locator('.close').click(); await page.evaluate(text => window.setDraftText(text), original);
  });
  await check('API authentication failures preserve draft and do not echo provider error bodies', async () => {
    responseMode = 'error'; await button.click(); await page.waitForTimeout(400); assert.equal(await apply.isDisabled(), true);
    assert.match(await status.innerText(), /拒绝访问/); assert.ok(!(await status.innerText()).includes('provider secret')); assert.equal(await draft(), original);
    await panel.locator('.close').click(); responseMode = 'normal';
  });
  await check('cancel ignores the eventual API result and leaves input unchanged', async () => {
    responseMode = 'slow'; await button.click(); await panel.locator('.cancel').click(); await page.waitForTimeout(1100);
    assert.match(await status.innerText(), /已取消/); assert.equal(await apply.isDisabled(), true); assert.equal(await draft(), original);
    await panel.locator('.close').click(); responseMode = 'normal';
  });
  await check('Ctrl+Shift+E opens enhancement without submitting and narrow dark mode stays in view', async () => {
    await page.setViewportSize({ width: 500, height: 780 }); await page.emulateMedia({ colorScheme: 'dark' });
    await editor.focus(); await page.keyboard.press('Control+Shift+E'); await waitReady();
    const box = await panel.locator('.panel').boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= 500 && box.y >= 0 && box.y + box.height <= 780);
    assert.equal(await page.evaluate(() => window.submitted), 0); await panel.locator('.close').click();
    await page.setViewportSize({ width: 1180, height: 900 }); await page.emulateMedia({ colorScheme: 'light' });
  });
  await check('textarea hosts also replace and restore multi-line text with input events', async () => {
    await editor.evaluate(el => { window.pmView.destroy(); const area = document.createElement('textarea'); area.className = 'ProseMirror'; area.value = '第一行\n第二行'; el.replaceWith(area); });
    await page.waitForTimeout(300); await open(); await apply.click(); await page.waitForTimeout(160);
    assert.equal(await editor.inputValue(), enhanced); await panel.locator('.undo').click(); await page.waitForTimeout(160); assert.equal(await editor.inputValue(), '第一行\n第二行');
  });
  await check('companion stop removes injected controls without touching the input', async () => {
    const state = JSON.parse(await readFile(path.join(scratch, 'runtime/state.json'), 'utf8'));
    await writeFile(path.join(scratch, 'runtime/stop.json'), JSON.stringify({ runId: state.runId }));
    await daemon; daemon = null; assert.equal(await page.locator('#prompt-spark-desktop-button').count(), 0); assert.equal(await editor.inputValue(), '第一行\n第二行');
  });
  console.log(`Desktop browser checks passed: ${results.length}. Screenshot: docs/desktop-preview.png`);
} finally {
  abort.abort(); if (daemon) await daemon.catch(() => {});
  if (context) await context.close(); await new Promise(resolve => server.close(resolve));
  // Only this test's newly created scratch directory is removed.
  await rm(scratch, { recursive: true, force: true });
}
