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
const contextReads = [];
let contextResponseMode = 'normal';
let responseMode = 'normal';
const original = '帮我写一份项目周报，说明进展、问题和下周计划。';
const enhanced = '请基于我提供的项目信息撰写周报，包含本周进展、遇到的问题和下周计划。缺失的信息用明确占位符标注，不编造项目事实。';
const fixtureThreadId = '11111111-2222-7333-8444-555555555555';
const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Prompt Spark · 桌面辅助兼容性测试</title><style>
body{background:#f7f8f3;color:#30392a;font:15px/1.8 "Segoe UI","Microsoft YaHei",sans-serif;margin:0;padding:55px}main{max-width:780px;margin:0 auto}header{display:flex;align-items:center;gap:12px;color:#6c7e56;font-size:13px}h1{font-size:36px;line-height:1.5;font-weight:500;letter-spacing:-1px;margin:30px 0 10px}p{color:#8e9b7d;font-size:13px}.chat{height:240px;border:1px dashed #dbe2cd;border-radius:18px;padding:25px;background:#f1f4e9;margin:35px 0 28px}.composer-surface-chrome{border:1px solid #d9e2ca;background:white;border-radius:20px;padding:20px}.ProseMirror,textarea{min-height:80px;outline:none;width:100%;border:0;font:14px/1.8 inherit;color:#37472b;resize:vertical}.toolbar{display:flex;align-items:center;justify-content:flex-end;gap:9px}.toolbar button{border:0;cursor:pointer;border-radius:50%;width:34px;height:34px;background:#35452b;color:#fff;font-size:22px}.attachment{display:inline-block;border:1px solid #dce4cf;border-radius:8px;padding:3px 9px;font-size:11px;color:#899a72;margin-bottom:10px}footer{font-size:11px;color:#a6af99;margin-top:16px}
</style><main><header>✧ &nbsp; PROMPT SPARK <span style="margin-left:auto;font-size:10px">独立测试窗口 · 不是真实聊天</span></header><h1>一点灵感，<br>让表达更清楚。</h1><p>星光按钮 → 模型增强 → 预览 → 替换草稿 → 撤销</p><div class="chat">测试场景：中文草稿、多行内容、附件保留、输入变化保护。<br>这个窗口用于验证桌面辅助程序，不会发送聊天消息。</div><form class="composer-surface-chrome" data-testid="composer" data-thread-id="${fixtureThreadId}"><div class="attachment" data-attachment>附件保留测试.txt</div><div class="ProseMirror" contenteditable="true" role="textbox" aria-label="聊天输入框">${original}</div><div class="toolbar"><button type="submit" aria-label="发送消息">↑</button></div></form><footer>增强稿只会写入草稿，发送操作仍由你决定。</footer></main><script>
window.submitted=0;window.controlledValue='';document.querySelector('form').addEventListener('submit',e=>{e.preventDefault();window.submitted++});document.addEventListener('input',e=>{if(e.target.matches('.ProseMirror,textarea'))window.controlledValue=e.target.innerText??e.target.value});
</script><script type="importmap">${JSON.stringify({ imports: Object.fromEntries(['prosemirror-model', 'prosemirror-state', 'prosemirror-view', 'prosemirror-transform', 'prosemirror-history', 'orderedmap', 'rope-sequence'].map(name => [name, `/modules/${name}`])) })}</script><script type="module">
import {Schema} from 'prosemirror-model'; import {EditorState} from 'prosemirror-state'; import {EditorView} from 'prosemirror-view'; import {history} from 'prosemirror-history';
const schema = new Schema({nodes:{doc:{content:'block+'},paragraph:{content:'inline*',group:'block',parseDOM:[{tag:'p'}],toDOM:()=>['p',0]},text:{group:'inline'},reference:{group:'inline',inline:true,atom:true,attrs:{label:{}},toDOM:node=>['span',{contenteditable:'false'},node.attrs.label],parseDOM:[{tag:'span[contenteditable=false]',getAttrs:dom=>({label:dom.textContent})}]}},marks:{strong:{parseDOM:[{tag:'strong'}],toDOM:()=>['strong',0]}}});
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
  daemon = runCompanion({ port: debugPort, expectedPid: 1, binary: 'fixture-only', runtimeRoot: path.join(scratch, 'runtime'), fixtureOrigin: origin, verifyOwner: async () => {}, readContextImpl: async ({threadId}) => {
    contextReads.push(threadId); const mode = contextResponseMode;
    await new Promise(resolve=>setTimeout(resolve,mode==='slow'?800:20));
    if (mode==='error') throw new Error('当前聊天的已保存记录无法读取（模拟故障），本次没有可用背景。');
    return {scope:'本机保存的最近 4 轮，存在更早未包含的记录；不代表完整历史。',messages:mode==='empty'?[]:[{role:'user',text:'上下文测试：只优化措辞，旧的卸载请求已经撤销。'},{role:'assistant',text:'保留原意，不补充事实。'}]};
  }, loadConfigImpl: async () => ({ apiKey: 'fake-test-key', baseUrl: `${origin}/v1`, model: 'simulated-model' }), signal: abort.signal });
  const button = page.locator('#prompt-spark-desktop-button').getByRole('button', { name: '增强提示词' });
  const panel = page.locator('#prompt-spark-desktop-panel');
  const editor = page.locator('.ProseMirror');
  const draft = () => editor.evaluate(el => el instanceof HTMLTextAreaElement ? el.value : window.pmView.state.doc.textBetween(0, window.pmView.state.doc.content.size, '\n'));
  const preview = panel.locator('.preview'), apply = panel.locator('.apply'), status = panel.locator('.status');
  const waitReady = async () => { await page.waitForFunction(() => { const root = document.querySelector('#prompt-spark-desktop-panel')?.shadowRoot; return root && !root.querySelector('.apply').disabled; }); };
  const open = async () => { await button.click(); await waitReady(); };
  const showContext = async () => { if (!(await panel.locator('.context-view').evaluate(el => el.open))) await panel.locator('.context-view > summary').click(); };
  const expandCard = async card => { if (!(await card.evaluate(el => el.open))) await card.locator(':scope > summary').click(); };
  const showOptions = async () => { if (!(await panel.locator('.options-section').isVisible())) await panel.locator('.options-toggle').click(); };
  const showHistory = async () => { if (!(await panel.locator('.history-view').evaluate(el=>el.open))) await panel.locator('.history-view > summary').click(); };
  const waitContextRead = async () => { await page.waitForFunction(()=>!document.querySelector('#prompt-spark-desktop-panel').shadowRoot.querySelector('.history-read').disabled); };
  const closePanel = async () => { if (await panel.locator('.panel').isVisible()) await panel.locator('.close').click(); };
  const modelHeld = async () => page.evaluate(()=>window.fixtureHeldDeliveries.filter(item=>item.method==='deliver'));
  const waitHeld = async count => page.waitForFunction(expected=>window.fixtureHeldDeliveries.filter(item=>item.method==='deliver').length>=expected,count);
  const releaseModel = async (index, override) => page.evaluate(({index,override})=>{
    const message=window.fixtureHeldDeliveries.filter(item=>item.method==='deliver')[index].message;
    window.fixtureOriginalDeliver({...message,...override});
  },{index,override});
  async function check(name, fn) { await fn(); results.push(name); console.log(`PASS ${name}`); }
  await check('injection adds exactly one toolbar button and keeps sibling attachment', async () => {
    await button.waitFor(); assert.equal(await page.locator('#prompt-spark-desktop-button').count(), 1); assert.equal(await page.locator('[data-attachment]').count(), 1);
    assert.equal(await button.evaluate(el => el.getRootNode().host.parentElement.className), 'toolbar');
    // Hold real fixture callbacks before applying them, then replay exact request IDs
    // to exercise UI race handling even when the backend has already cancelled a job.
    await page.evaluate(()=>{
      const api=window.__PROMPT_SPARK_DESKTOP__;window.fixtureHeldDeliveries=[];window.fixtureHoldModel=false;window.fixtureHoldContext=false;
      for(const method of ['deliver','deliverContext']){
        const original=api[method].bind(api);window[method==='deliver'?'fixtureOriginalDeliver':'fixtureOriginalContext']=original;
        api[method]=message=>{
          if(method==='deliver'?window.fixtureHoldModel:window.fixtureHoldContext){window.fixtureHeldDeliveries.push({method,message:structuredClone(message)});return;}
          return original(message);
        };
      }
    });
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
  await check('real CDP binding includes current draft and reports unreadable attachment without sending', async () => {
    await open(); assert.equal(await preview.inputValue(), enhanced); assert.equal(await draft(), original);
    const parts = requests[0].messages.find(m => m.role === 'user').content;
    assert.equal(parts[0].text, original); assert.match(JSON.stringify(parts), /无法读取正文/); assert.equal(await page.evaluate(() => window.submitted), 0);
    assert.equal(contextReads.at(-1), fixtureThreadId); assert.match(JSON.stringify(parts), /上下文测试/);
    const docs = fileURLToPath(new URL('../docs/', import.meta.url)); await mkdir(docs, { recursive: true });
    await page.screenshot({ path: path.join(docs, 'desktop-preview.png') });
  });
  await check('expanded defaults keep settings, unreadable feedback and primary action reachable', async () => {
    assert.equal(await panel.locator('.options-section').isVisible(), true);
    assert.equal(await panel.locator('.options-toggle').getAttribute('aria-expanded'), 'true');
    assert.equal(await panel.locator('.include-history').isChecked(), true);
    assert.equal(await panel.locator('.include-history').isEnabled(), true);
    assert.equal(await panel.locator('.original').isVisible(), false);
    assert.equal(await panel.locator('.context-list').isVisible(), false);
    assert.equal(await panel.locator('.history-read').isVisible(), false);
    assert.match(await panel.locator('.context-view > summary').innerText(), /未读取/);
    assert.match(await panel.locator('.attachment-alert').innerText(), /不会包含未读取的正文/);
    assert.equal(await panel.locator('.close svg').count(), 1);
    const closeBox = await panel.locator('.close').boundingBox(); assert.equal(closeBox.width, 32); assert.equal(closeBox.height, 32);
    await page.locator('[data-testid=composer]').evaluate(el=>el.style.cssText='position:fixed;bottom:12px;left:12px;width:calc(100vw - 24px);box-sizing:border-box');
    await page.setViewportSize({width: 1180, height: 650});
    await page.waitForTimeout(150);
    const box = await apply.boundingBox(); assert.ok(box.y > 0 && box.y + box.height <= 650);
    await panel.locator('.source-view > summary').click(); assert.equal(await panel.locator('.original').innerText(), original);
    await panel.locator('.source-view > summary').click();
    await page.setViewportSize({width:1180,height:900});
    await page.locator('[data-testid=composer]').evaluate(el=>el.removeAttribute('style'));
  });
  await check('native selects keep complete keyboard focus rings and retain popup and selection controls', async () => {
    for(const selector of ['.mode','.scene','.strength']){
      const control=panel.locator(selector),value=await control.inputValue();await control.focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
      const geometry=await control.evaluate(el=>{
        const css=getComputedStyle(el),box=el.getBoundingClientRect(),clip=el.closest('.content').getBoundingClientRect(),outward=Math.max(0,parseFloat(css.outlineWidth)+parseFloat(css.outlineOffset));
        return {focused:el.matches(':focus-visible'),outline:parseFloat(css.outlineWidth),left:box.left-outward-clip.left,top:box.top-outward-clip.top,right:clip.right-box.right-outward,bottom:clip.bottom-box.bottom-outward};
      });
      assert.equal(geometry.focused,true);assert.ok(geometry.outline>0,'A visible focus indicator must remain');
      for(const edge of ['left','top','right','bottom'])assert.ok(geometry[edge]>=-.5,`${selector} focus ring must fit inside the ${edge} scroll boundary`);
      await control.click();assert.equal(await control.evaluate(el=>el.matches(':open')),true,'An actual click opens the native menu');
      await page.keyboard.press('Escape');assert.equal(await control.evaluate(el=>el.matches(':open')),false);assert.equal(await control.inputValue(),value);assert.equal(await panel.locator('.panel').isVisible(),true);
      await page.keyboard.press('Alt+ArrowDown');assert.equal(await control.evaluate(el=>el.matches(':open')),true,'Keyboard opens the native menu');
      await page.keyboard.press('Escape');assert.equal(await control.inputValue(),value);
    }
    const before=requests.length;await panel.locator('.scene').focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowDown');assert.equal(await panel.locator('.scene').inputValue(),'general');
    assert.equal(requests.length,before,'Keyboard selection changes local settings without a model call');
    await page.keyboard.press('Home');assert.equal(await panel.locator('.scene').inputValue(),'auto');await panel.locator('.regenerate').click();await waitReady();
  });
  await check('options stay local until a clear preview action is requested', async () => {
    const before = requests.length, readsBefore = contextReads.length;
    await showOptions(); await panel.locator('.scene').selectOption('writing');
    assert.equal(requests.length, before); assert.equal(contextReads.length, readsBefore); assert.equal(await apply.isDisabled(), true);
    assert.equal(await apply.isVisible(), true);assert.equal(await panel.locator('.regenerate').evaluate(el=>el.classList.contains('primary')), true);
    assert.match(await panel.locator('.options-summary').innerText(), /写作表达/);
    await panel.locator('.options-toggle').click(); await panel.locator('.regenerate').click(); await waitReady();
    assert.equal(requests.length, before + 1); assert.match(await panel.locator('.options-summary').innerText(), /写作表达/);
    await showOptions(); await panel.locator('.scene').selectOption('auto');
    await panel.locator('.options-toggle').click(); await panel.locator('.regenerate').click(); await waitReady();
    await showOptions();
  });
  await check('hovered primary buttons retain their theme background and readable text contrast', async () => {
    const composer=page.locator('[data-testid=composer]');
    const assertPrimaryHover=async control=>{
      await control.hover();await page.waitForTimeout(200);
      const colors=await control.evaluate(el=>{
        const css=getComputedStyle(el),probe=document.createElement('span');probe.style.color='var(--primary)';el.getRootNode().append(probe);
        const expected=getComputedStyle(probe).color;probe.remove();return {background:css.backgroundColor,foreground:css.color,expected};
      });
      assert.equal(colors.background,colors.expected,'Hover must retain the primary theme token');
      const luminance=color=>color.match(/[\d.]+/g).slice(0,3).map(Number).map(value=>{value/=255;return value<=.04045?value/12.92:((value+.055)/1.055)**2.4;}).reduce((sum,value,index)=>sum+value*[.2126,.7152,.0722][index],0);
      const values=[luminance(colors.background),luminance(colors.foreground)].sort((a,b)=>a-b);
      assert.ok((values[1]+.05)/(values[0]+.05)>=4.5,'Enabled primary label needs readable contrast');
    };
    for(const [theme,background] of [['light','#fff'],['dark','#292929']]){
      await composer.evaluate((el,value)=>el.style.backgroundColor=value,background);
      await page.waitForFunction(value=>document.querySelector('#prompt-spark-desktop-panel').dataset.theme===value,theme);
      await assertPrimaryHover(apply);
    }
    const before=requests.length;await panel.locator('.scene').selectOption('writing');await assertPrimaryHover(panel.locator('.regenerate'));assert.equal(requests.length,before);
    await panel.locator('.scene').selectOption('auto');await panel.locator('.regenerate').click();await waitReady();
    await composer.evaluate(el=>el.style.removeProperty('background-color'));await page.waitForFunction(()=>document.querySelector('#prompt-spark-desktop-panel').dataset.theme==='light');
  });
  await check('expanded detail scrolls independently while actions remain reachable on small screens', async () => {
    await page.locator('[data-testid=composer]').evaluate(el=>el.style.cssText='position:fixed;bottom:12px;left:12px;width:calc(100vw - 24px);box-sizing:border-box');
    await page.setViewportSize({width:390,height:540}); await showContext(); await expandCard(panel.locator('.context-card'));
    await page.waitForTimeout(150);
    const box = await apply.boundingBox(); assert.ok(box.x>=0 && box.x+box.width<=390 && box.y>=0 && box.y+box.height<=540);
    const content=panel.locator('.content'); await content.evaluate(el=>el.scrollTop=el.scrollHeight);
    const after=await apply.boundingBox(); assert.equal(after.y,box.y);
    await panel.locator('.context-view > summary').click(); await page.setViewportSize({width:1180,height:900});
    await page.locator('[data-testid=composer]').evaluate(el=>el.removeAttribute('style'));
  });
  await check('editable preview replaces a controlled contenteditable and custom undo restores original', async () => {
    await preview.fill(enhanced + '\n\n请保持简洁。'); await apply.click(); await page.waitForTimeout(220);
    assert.equal(await draft(), enhanced + '\n\n请保持简洁。', await status.innerText());
    assert.equal(await page.evaluate(() => window.controlledValue), enhanced + '\n\n请保持简洁。');
    await panel.locator('.undo').click(); await page.waitForTimeout(180); assert.equal(await draft(), original);
    assert.equal(await panel.locator('.toast').isVisible(),false,'Successful undo removes obsolete replacement feedback');
    assert.equal(await page.locator('[data-attachment]').count(), 1); assert.equal(await page.evaluate(() => window.submitted), 0);
  });
  await check('draft edits after preview block replacement', async () => {
    await open(); await editor.fill('用户刚刚写下的新内容'); await page.waitForTimeout(180); assert.equal(await apply.isDisabled(), true);
    assert.equal(await panel.locator('.apply-reason').isVisible(), false, 'Do not repeat the stale-draft warning');
    assert.equal(await panel.locator('.regenerate').evaluate(el=>el.classList.contains('primary')),true);assert.equal(await panel.locator('.copy').isDisabled(),true);assert.equal(await preview.inputValue(),'');
    assert.match(await status.innerText(), /变化/); await panel.locator('.close').click(); await editor.fill(original);
  });
  await check('late results cannot overwrite edits made during API request', async () => {
    responseMode = 'slow'; await button.click(); await page.waitForTimeout(100); await editor.fill('请求期间的新内容');
    await page.waitForTimeout(1050); assert.equal(await apply.isDisabled(), true); assert.equal(await draft(), '请求期间的新内容');
    await panel.locator('.close').click(); await editor.fill(original); responseMode = 'normal';
  });
  await check('clearing or changing text clears old preview, synchronizes source and makes empty enhancement local-only', async () => {
    await open();await preview.fill('仅属于第一段输入的已编辑结果');await editor.fill('');await page.waitForTimeout(180);
    assert.equal(await preview.inputValue(),'');assert.equal(await panel.locator('.count').textContent(),'0 字符');
    assert.equal(await panel.locator('.copy').isDisabled(),true);assert.equal(await apply.isDisabled(),true);
    assert.equal(await panel.locator('.preview').evaluate(el=>el.readOnly),false);
    const before=requests.length,readsBefore=contextReads.length;
    if(await panel.locator('.regenerate').isEnabled())await panel.locator('.regenerate').click();
    await page.waitForTimeout(180);assert.equal(requests.length,before);assert.equal(contextReads.length,readsBefore);assert.equal(await preview.inputValue(),'');
    await editor.fill('第二段输入：只整理表达');await page.waitForTimeout(180);
    assert.equal(await preview.inputValue(),'');assert.equal(await panel.locator('.count').textContent(),`${'第二段输入：只整理表达'.length} 字符`);
    assert.equal(await panel.locator('.original').textContent(),'第二段输入：只整理表达');
    await panel.locator('.regenerate').click();await waitReady();assert.equal(requests.at(-1).messages[1].content[0].text,'第二段输入：只整理表达');
    await closePanel();await editor.fill(original);
  });
  await check('late exact request callbacks cannot change a newer source loading, error or result state', async () => {
    await page.evaluate(()=>{window.fixtureHeldDeliveries=[];window.fixtureHoldModel=true;});
    await button.click();await waitHeld(1);const old=(await modelHeld())[0].message;
    await editor.fill('新文本 B：准备重新优化');await page.waitForTimeout(180);
    assert.equal(await preview.inputValue(),'');await panel.locator('.regenerate').click();await waitHeld(2);
    const loading=await status.innerText();assert.equal(await preview.evaluate(el=>el.readOnly),true);
    await releaseModel(0,{error:'旧请求错误，不得覆盖新请求',result:undefined});
    assert.equal(await status.innerText(),loading);assert.equal(await preview.evaluate(el=>el.readOnly),true);assert.equal(await apply.isDisabled(),true);
    await releaseModel(1,{error:'新文本 B 的当前请求失败',result:undefined});
    assert.match(await status.innerText(),/新文本 B 的当前请求失败/);assert.equal(await preview.inputValue(),'');
    await releaseModel(0,{result:{text:'旧文本 A 的迟到结果'},error:undefined});
    assert.match(await status.innerText(),/新文本 B 的当前请求失败/);assert.equal(await preview.inputValue(),'');
    await panel.locator('.regenerate').click();await waitHeld(3);await releaseModel(2,{result:{text:'只属于 B 的有效结果'},error:undefined});await waitReady();
    await releaseModel(0,{result:{text:'旧文本 A 的再次迟到结果'},error:undefined});
    assert.equal(await preview.inputValue(),'只属于 B 的有效结果');assert.equal(await apply.isEnabled(),true);
    assert.ok(old.requestId);await page.evaluate(()=>window.fixtureHoldModel=false);await closePanel();await editor.fill(original);
  });
  await check('programmatic source changes and synchronous A-B-A changes reject held responses without input events', async () => {
    await page.evaluate(()=>{window.fixtureHeldDeliveries=[];window.fixtureHoldModel=true;});await button.click();await waitHeld(1);
    await page.evaluate(()=>{
      window.setDraftText('程序切换到另一段文字');
      const message=window.fixtureHeldDeliveries.find(item=>item.method==='deliver').message;
      window.fixtureOriginalDeliver({...message,result:{text:'不得写入另一段文字的旧结果'}});
    });
    await page.waitForTimeout(180);assert.equal(await preview.inputValue(),'');assert.equal(await apply.isDisabled(),true);
    assert.equal(await panel.locator('.original').textContent(),'程序切换到另一段文字');
    await page.evaluate(text=>window.setDraftText(text),original);await page.waitForTimeout(180);
    await panel.locator('.regenerate').click();await waitHeld(2);
    await page.evaluate(text=>{
      window.setDraftText('同步中间文本 B');window.setDraftText(text);
      const message=window.fixtureHeldDeliveries.filter(item=>item.method==='deliver')[1].message;
      window.fixtureOriginalDeliver({...message,result:{text:'ABA 不得复活的旧结果'}});
    },original);
    await page.waitForTimeout(180);assert.equal(await preview.inputValue(),'');assert.equal(await panel.locator('.copy').isDisabled(),true);assert.equal(await apply.isDisabled(),true);
    await page.evaluate(()=>window.fixtureHoldModel=false);await closePanel();await editor.fill(original);
  });
  await check('empty input discards late context completion without model calls or stale feedback', async () => {
    await page.evaluate(()=>{window.fixtureHeldDeliveries=[];window.fixtureHoldContext=true;});const before=requests.length;
    await button.click();await page.waitForFunction(()=>window.fixtureHeldDeliveries.some(item=>item.method==='deliverContext'));
    await editor.fill('');await page.waitForTimeout(100);const emptyStatus=await status.innerText();
    await page.evaluate(()=>window.fixtureOriginalContext(window.fixtureHeldDeliveries.find(item=>item.method==='deliverContext').message));
    await page.waitForTimeout(180);assert.equal(requests.length,before);assert.equal(await preview.inputValue(),'');assert.equal(await status.innerText(),emptyStatus);
    assert.equal(await panel.locator('.count').textContent(),'0 字符');assert.equal(await panel.locator('.history-preview').inputValue(),'');
    assert.equal(await panel.locator('.history-preview').evaluate(el=>el.hidden),true);assert.equal(await panel.locator('.cancel').isVisible(),false);
    await page.evaluate(()=>window.fixtureHoldContext=false);await closePanel();await editor.fill(original);
  });
  await check('unchanged replacement keeps a truthful undo entry and successful undo removes the toast', async () => {
    await open();await apply.click();await page.waitForTimeout(180);await editor.focus();await page.waitForTimeout(1200);
    assert.equal(await draft(),enhanced);assert.equal(await panel.locator('.toast').isVisible(),true);assert.equal(await panel.locator('.undo').isVisible(),true);
    assert.equal(await panel.locator('.toast span').textContent(),'已替换草稿，尚未发送');
    await panel.locator('.undo').click();await page.waitForTimeout(180);assert.equal(await draft(),original);assert.equal(await panel.locator('.toast').isVisible(),false);
  });
  await check('actual undo rejection is explicit, preserves unchanged draft and allows a valid retry', async () => {
    await open();await apply.click();await page.waitForTimeout(180);
    await page.evaluate(()=>{window.fixtureExecCommand=document.execCommand;document.execCommand=function(command,...args){return command==='insertText'?false:window.fixtureExecCommand.call(this,command,...args);};});
    await panel.locator('.undo').click();await page.waitForTimeout(100);assert.equal(await draft(),enhanced);
    assert.match(await panel.locator('.toast span').textContent(),/撤销失败/);assert.ok(!(await panel.locator('.toast span').textContent()).includes('已替换草稿，尚未发送'));
    assert.equal(await panel.locator('.undo').isVisible(),true);
    await page.evaluate(()=>document.execCommand=window.fixtureExecCommand);await panel.locator('.undo').click();await page.waitForTimeout(180);
    assert.equal(await draft(),original);assert.equal(await panel.locator('.toast').isVisible(),false);
  });
  await check('undo refuses to overwrite subsequent user changes', async () => {
    await open(); await apply.click(); await page.waitForTimeout(160); await editor.fill('替换后的人工修改');
    await page.waitForTimeout(180);assert.equal(await draft(), '替换后的人工修改');assert.equal(await panel.locator('.undo').isVisible(),false);
    assert.match(await panel.locator('.toast span').innerText(), /已变化|失效|停止/);assert.ok(!(await panel.locator('.toast span').innerText()).includes('已替换草稿，尚未发送'));
    await panel.locator('.dismiss').click();await editor.fill(original);
  });
  await check('switching chat invalidates a replacement toast without implying an attempted undo', async () => {
    await open();await apply.click();await page.waitForTimeout(180);
    await page.locator('[data-testid=composer]').evaluate(el=>el.setAttribute('data-thread-id','aaaaaaaa-bbbb-7ccc-8ddd-eeeeeeeeeeee'));await page.waitForTimeout(1100);
    assert.equal(await panel.locator('.toast').isVisible(),false);assert.equal(await panel.locator('.undo').isVisible(),false);assert.equal(await draft(),enhanced);
    await page.locator('[data-testid=composer]').evaluate((el,id)=>el.setAttribute('data-thread-id',id),fixtureThreadId);await editor.fill(original);await page.waitForTimeout(180);
  });
  await check('route changes invalidate current preview', async () => {
    await open(); await page.evaluate(() => history.pushState({}, '', '/another-chat')); await page.waitForTimeout(1100);
    assert.equal(await apply.isDisabled(), true); await panel.locator('.close').click(); await page.evaluate(() => history.pushState({}, '', '/'));
  });
  await check('rich inline reference chips are not flattened or replaced', async () => {
    await page.evaluate(() => window.addReference());
    await button.click(); await page.waitForTimeout(450); assert.equal(await apply.isDisabled(), true); assert.match(await panel.locator('.apply-reason').innerText(), /内嵌图片、引用/);
    // A later copy success must not erase the persistent explanation.
    await status.evaluate(el => { el.textContent = '增强稿已复制。'; }); assert.match(await panel.locator('.apply-reason').innerText(), /暂不能一键替换/);
    assert.equal(await editor.locator('[contenteditable=false]').count(), 1); await panel.locator('.close').click(); await page.evaluate(text => window.setDraftText(text), original);
  });
  await check('ordinary marked text can replace and undo without unnecessary format lockout', async () => {
    await page.evaluate(()=>{const view=window.pmView;view.dispatch(view.state.tr.addMark(0,view.state.doc.content.size,view.state.schema.marks.strong.create()));});
    assert.equal(await editor.locator('strong').count(),1);await open();await apply.click();await page.waitForTimeout(180);assert.equal(await draft(),enhanced);
    await panel.locator('.undo').click();await page.waitForTimeout(180);assert.equal(await draft(),original);
  });
  await check('same-route chat identity changes also invalidate a preview', async () => {
    await open(); await page.locator('[data-testid=composer]').evaluate(el => el.setAttribute('data-thread-id', 'another-thread'));
    await page.waitForTimeout(1100); assert.equal(await apply.isDisabled(), true); await panel.locator('.close').click();
    await page.locator('[data-testid=composer]').evaluate((el,id) => el.setAttribute('data-thread-id',id), fixtureThreadId);
  });
  await check('HTML-like prompt text is displayed as text and never executes', async () => {
    const hostile = '<img src=x onerror="window.promptWasExecuted=true"> 请写一份报告';
    await page.evaluate(text => window.setDraftText(text), hostile); await open();
    await panel.locator('.source-view > summary').click();
    assert.equal(await panel.locator('.original').innerText(), hostile); assert.equal(await panel.locator('.original img').count(), 0);
    await panel.locator('.source-view > summary').click();
    assert.equal(await page.evaluate(() => window.promptWasExecuted === true), false); await panel.locator('.close').click(); await page.evaluate(text => window.setDraftText(text), original);
  });
  await check('API authentication failures preserve draft and do not echo provider error bodies', async () => {
    await open();await preview.fill('属于当前原始输入的手工编辑预览');await closePanel();
    const priorResult=await preview.inputValue();responseMode = 'error'; await button.click(); await page.waitForFunction(()=>document.querySelector('#prompt-spark-desktop-panel').shadowRoot.querySelector('.status').textContent.includes('拒绝访问')); assert.equal(await apply.isDisabled(), true);
    assert.match(await status.innerText(), /拒绝访问/); assert.ok(!(await status.innerText()).includes('provider secret')); assert.equal(await draft(), original);
    assert.equal(await preview.inputValue(),priorResult);assert.equal(await panel.locator('.copy').isEnabled(),true,'An earlier result remains available to copy after a failed retry');
    await panel.locator('.close').click(); responseMode = 'normal';
  });
  await check('cancel ignores the eventual API result and leaves input unchanged', async () => {
    responseMode = 'slow'; const before=requests.length;await button.click(); await page.waitForFunction(()=>document.querySelector('#prompt-spark-desktop-panel').shadowRoot.querySelector('.status').textContent.includes('模型'));
    assert.equal(await preview.getAttribute('readonly'), '');assert.equal(await panel.locator('.copy').isDisabled(),true);await panel.locator('.cancel').click(); await page.waitForTimeout(1100);
    assert.equal(requests.length,before+1);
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
  await check('current image attachment reaches multimodal API and survives replace and undo', async () => {
    await page.locator('[data-attachment]').evaluate(el => { const canvas=document.createElement('canvas'); canvas.width=48;canvas.height=24;canvas.getContext('2d').fillText('UI',1,15);const img=document.createElement('img');img.src=canvas.toDataURL();img.alt='按钮截图.png';el.replaceChildren(img); });
    await open();
    const parts=requests.at(-1).messages[1].content; assert.ok(parts.some(part=>part.type==='image_url'&&part.image_url.url.startsWith('data:image/png;base64,')));
    await showContext();assert.match(await panel.locator('.attachment-summary').innerText(), /1 张图片/);
    const source=await page.locator('[data-attachment] img').getAttribute('src'); await apply.click(); await page.waitForTimeout(200);
    assert.equal(await page.locator('[data-attachment] img').getAttribute('src'),source);await panel.locator('.undo').click();await page.waitForTimeout(200);assert.equal(await draft(),original);
  });
  await check('attachment changes after preview disable replacement with an explicit reason', async () => {
    await open(); await page.locator('[data-attachment] img').evaluate(img=>{const c=document.createElement('canvas');c.width=20;c.height=20;img.src=c.toDataURL();});
    await page.waitForTimeout(1100);assert.equal(await apply.isDisabled(),true);assert.match(await status.innerText(),/附件或聊天已变化/);assert.equal(await panel.locator('.apply-reason').isVisible(),false);await panel.locator('.close').click();
  });
  await check('attachment opt-out sends only text and manual UTF-8 text can be included', async () => {
    await button.click();await waitReady();await showContext();await panel.locator('.include-attachments').uncheck();await panel.locator('.regenerate').click();await waitReady();
    const sent=requests.at(-1).messages[1].content;assert.equal(sent[0].text,original);assert.ok(!JSON.stringify(sent).includes('image_url'));assert.ok(!JSON.stringify(sent).includes('按钮截图.png'));
    await panel.locator('.attachment-files').setInputFiles({name:'repro.md',mimeType:'text/markdown',buffer:Buffer.from('已确认：按钮灰色。原因待验证。')});
    await panel.locator('.include-attachments').check();await panel.locator('.regenerate').click();await waitReady();assert.match(JSON.stringify(requests.at(-1).messages[1]),/原因待验证/);await panel.locator('.close').click();
    await panel.locator('.attachment-files').setInputFiles([]);
  });
  await check('unsupported files are explicit gaps instead of invented contents', async () => {
    await open();await panel.locator('.attachment-files').setInputFiles({name:'records.pdf',mimeType:'application/pdf',buffer:Buffer.from('not-a-real-pdf')});
    await panel.locator('.regenerate').click();await waitReady();assert.match(await panel.locator('.context-list').textContent(),/此格式尚不能读取/);
    assert.match(JSON.stringify(requests.at(-1).messages[1]),/records.pdf/);assert.ok(!JSON.stringify(requests.at(-1)).includes('not-a-real-pdf'));
    await panel.locator('.close').click();await panel.locator('.attachment-files').setInputFiles([]);
  });
  await check('remote image locations are not fetched and are reported as unreadable', async () => {
    await page.locator('[data-attachment] img').evaluate(img=>{img.src='https://example.invalid/private.png';});
    await open();assert.ok(!requests.at(-1).messages[1].content.some(part=>part.type==='image_url'));assert.match(await panel.locator('.context-list').textContent(),/不可安全读取/);
    await panel.locator('.close').click();await page.locator('[data-attachment]').evaluate(el=>{el.textContent='附件保留测试.txt';});
  });
  await check('native annotation data exposes selected text and comment separately, never as a missing file', async () => {
    await page.locator('[data-attachment]').evaluate(node=>{node.textContent='1 条注释';node.__reactFiber$sparkFixture={memoizedProps:{attachmentKind:'annotation',count:1},return:{memoizedProps:{annotations:[{id:'note-1',text:'替换按钮',annotation:'这里应保留我的原意，不要增加信息。'}]},return:null}};});
    await open();await showContext();const card=panel.locator('.context-card[data-kind=annotation]');assert.equal(await card.count(),1);await expandCard(card);
    assert.equal(await card.getByText('选中文字',{exact:true}).isVisible(),true);assert.equal(await card.getByText('这里应保留我的原意，不要增加信息。',{exact:true}).isVisible(),true);
    assert.ok(!(await card.textContent()).includes('原文件'));assert.match(JSON.stringify(requests.at(-1).messages[1]),/用户注释/);
    await page.locator('[data-attachment]').evaluate(node=>{node.__reactFiber$sparkFixture.return.memoizedProps.annotations[0].annotation='修改后的注释';});
    await page.waitForTimeout(1100);assert.equal(await apply.isDisabled(),true);await panel.locator('.close').click();
  });
  await check('quote-only annotation is shown as an intentionally empty comment, not an unreadable attachment', async () => {
    await page.locator('[data-attachment]').evaluate(node=>{node.__reactFiber$sparkFixture.return.memoizedProps.annotations[0].annotation='';});
    await open();await showContext();const card=panel.locator('.context-card[data-kind=annotation]');await expandCard(card);assert.match(await card.textContent(),/未填写注释（仅选中了文字）/);assert.ok(!(await card.textContent()).includes('缺口'));await panel.locator('.close').click();
  });
  await check('annotation reader stops at composer boundary and does not execute native callbacks', async () => {
    await page.locator('[data-attachment]').evaluate(node=>{window.nativeTooltipExecuted=false;node.__reactFiber$sparkFixture={memoizedProps:{attachmentKind:'annotation',count:1,tooltipContent:()=>{window.nativeTooltipExecuted=true;}},return:{stateNode:document.querySelector('.chat'),memoizedProps:{annotations:[{id:'unrelated',text:'private-history-text',annotation:'unrelated-private-comment'}]},return:null}};});
    await open();await showContext();assert.ok(!JSON.stringify(requests.at(-1)).includes('private-history'));assert.equal(await page.evaluate(()=>window.nativeTooltipExecuted),false);assert.match(await panel.locator('.context-list').textContent(),/客户端未暴露/);await panel.locator('.close').click();
  });
  await check('count-only annotation reports a body gap and accepts an explicit text supplement', async () => {
    await page.locator('[data-attachment]').evaluate(node=>{delete node.__reactFiber$sparkFixture;node.textContent='1 条注释';});
    await open();await showContext();let card=panel.locator('.context-card[data-kind=annotation]');await expandCard(card);assert.match(await card.textContent(),/客户端未暴露选中文字和注释正文/);assert.equal(await card.getByRole('button',{name:'补充／更换此原文件'}).count(),0);
    await card.getByRole('textbox',{name:'1 条注释：补充选中文字',exact:true}).fill('附件正文');await card.getByRole('textbox',{name:'1 条注释：补充注释正文',exact:true}).fill('请展示完整内容，不要只有计数。');
    const before=requests.length;await card.getByRole('button',{name:'保存注释补充'}).click();await page.waitForTimeout(150);assert.equal(requests.length,before);
    card=panel.locator('.context-card[data-kind=annotation]');await expandCard(card);assert.match(await card.textContent(),/请展示完整内容，不要只有计数/);await panel.locator('.regenerate').click();await waitReady();assert.match(JSON.stringify(requests.at(-1).messages[1]),/请展示完整内容，不要只有计数/);assert.ok(!JSON.stringify(requests.at(-1).messages[1]).includes('未暴露'));
    await panel.locator('.close').click();
  });
  await check('missing original can be replaced by a differently named file with a readable body', async () => {
    await page.locator('[data-attachment]').evaluate(node=>{node.textContent='missing-original.md';});await open();await showContext();let card=panel.locator('.context-card[data-kind=file]');await expandCard(card);assert.match(await card.textContent(),/未向面板提供可读取的原文件/);
    const before=requests.length;const[chooser]=await Promise.all([page.waitForEvent('filechooser'),card.getByRole('button',{name:'补充／更换此原文件'}).click()]);await chooser.setFiles({name:'provided-copy.md',mimeType:'text/markdown',buffer:Buffer.from('这是补充原文件的完整正文。\n第二段：按钮禁用条件。')});
    await page.waitForTimeout(180);assert.equal(requests.length,before);card=panel.locator('.context-card[data-kind=file]');await expandCard(card);assert.match(await card.textContent(),/这是补充原文件的完整正文/);assert.match(await card.textContent(),/missing-original.md/);assert.ok(!(await card.textContent()).includes('未向面板提供'));
    await panel.locator('.regenerate').click();await waitReady();assert.match(JSON.stringify(requests.at(-1).messages[1]),/按钮禁用条件/);await panel.locator('.close').click();
  });
  await check('attachment status labels do not invalidate a result but changed File objects do', async () => {
    await page.locator('[data-attachment]').evaluate(node=>{
      node.innerHTML='<span>stable-file.txt</span><span class="upload-status">上传完成</span>';
      node.__reactFiber$sparkFixture={memoizedProps:{file:new File(['body one'],'stable-file.txt',{type:'text/plain',lastModified:123})},return:null};
    });
    await open();await page.locator('.upload-status').evaluate(el=>el.textContent='同步完成');await page.waitForTimeout(1100);
    assert.equal(await apply.isEnabled(),true);assert.ok(!(await status.innerText()).includes('已变化'));
    await page.locator('[data-attachment]').evaluate(node=>node.__reactFiber$sparkFixture.memoizedProps.file=new File(['body two'],'stable-file.txt',{type:'text/plain',lastModified:123}));
    await page.waitForTimeout(1100);assert.equal(await apply.isDisabled(),true);assert.match(await status.innerText(),/已变化/);await panel.locator('.close').click();
  });
  await check('viewing an accessible native File with empty draft calls no model and never executes markup', async () => {
    await page.locator('[data-attachment]').evaluate(node=>{node.textContent='safe.md';node.__reactFiber$sparkFixture={memoizedProps:{file:new File(['<img src=x onerror="window.contextExecuted=true">\n正文可见'], 'safe.md',{type:'text/markdown'})},return:null};});
    await page.evaluate(()=>window.setDraftText(''));const before=requests.length,readsBefore=contextReads.length;await button.click();await page.waitForTimeout(180);await showContext();const card=panel.locator('.context-card[data-kind=file]');await expandCard(card);assert.match(await card.textContent(),/正文可见/);assert.equal(await card.locator('img').count(),0);assert.equal(requests.length,before);assert.equal(contextReads.length,readsBefore);assert.equal(await page.evaluate(()=>window.contextExecuted===true),false);
    assert.equal(await preview.inputValue(),'');assert.equal(await panel.locator('.copy').isDisabled(),true);assert.equal(await apply.isDisabled(),true);assert.equal(await panel.locator('.count').textContent(),'0 字符');
    await panel.locator('.refresh-attachments').click();await page.waitForTimeout(150);assert.equal(requests.length,before);await panel.locator('.close').click();await page.evaluate(text=>window.setDraftText(text),original);
  });
  await check('manual file and annotation supplements do not leak across chats', async () => {
    await page.evaluate(()=>history.pushState({},'','/context-other-chat'));await page.waitForTimeout(1100);
    await page.locator('[data-attachment]').evaluate(node=>{delete node.__reactFiber$sparkFixture;node.textContent='1 条注释';});await open();assert.ok(!JSON.stringify(requests.at(-1)).includes('请展示完整内容，不要只有计数'));assert.ok(!JSON.stringify(requests.at(-1)).includes('这是补充原文件的完整正文'));
    await panel.locator('.close').click();await page.locator('[data-attachment]').evaluate(node=>node.textContent='附件保留测试.txt');await page.evaluate(()=>history.pushState({},'','/'));await page.waitForTimeout(1100);await panel.locator('.context-view').evaluate(el=>el.open=false);
  });
  await check('quick reply shortcut uses minimal rewrite instructions and supports editable source', async () => {
    await editor.focus();await page.keyboard.press('Control+Shift+Q');await waitReady();assert.equal(await panel.locator('.mode').inputValue(),'reply');
    await panel.locator('.reply-source').fill('大概第二个吧，但时间还没定');assert.equal(await apply.isDisabled(),true);await panel.locator('.regenerate').click();await waitReady();
    const messages=requests.at(-1).messages;assert.match(messages[0].content,/不擅自替用户选择/);assert.equal(messages[1].content[0].text,'大概第二个吧，但时间还没定');assert.equal(await draft(),original);
    await panel.locator('.close').click();
  });
  await check('clearing the editable reply clears its preview and source count and does not send an empty reply', async () => {
    await editor.focus();await page.keyboard.press('Control+Shift+Q');await waitReady();
    await panel.locator('.reply-source').fill('');await page.waitForTimeout(100);
    assert.equal(await preview.inputValue(),'');assert.equal(await panel.locator('.count').textContent(),'0 字符');assert.equal(await panel.locator('.copy').isDisabled(),true);assert.equal(await apply.isDisabled(),true);
    const before=requests.length,readsBefore=contextReads.length;if(await panel.locator('.regenerate').isEnabled())await panel.locator('.regenerate').click();await page.waitForTimeout(180);
    assert.equal(requests.length,before);assert.equal(contextReads.length,readsBefore);assert.equal(await preview.inputValue(),'');
    await panel.locator('.reply-source').fill('仍未决定，请保留这个意思');assert.equal(await panel.locator('.count').textContent(),`${'仍未决定，请保留这个意思'.length} 字符`);
    await panel.locator('.regenerate').click();await waitReady();assert.equal(requests.at(-1).messages[1].content[0].text,'仍未决定，请保留这个意思');await closePanel();
  });
  await check('panel drags, stays put, resizes with keyboard, clamps to viewport and resets', async () => {
    await open();const surface=panel.locator('.panel'),head=panel.locator('.head'),first=await surface.boundingBox(),h=await head.boundingBox();
    await page.mouse.move(h.x+80,h.y+10);await page.mouse.down();await page.mouse.move(h.x+30,h.y+45,{steps:6});await page.mouse.up();
    const moved=await surface.boundingBox();assert.ok(Math.abs(moved.x-first.x)>20||Math.abs(moved.y-first.y)>20);await page.waitForTimeout(1200);assert.deepEqual(await surface.boundingBox(),moved);
    await head.focus();await page.keyboard.press('Alt+ArrowRight');const resized=await surface.boundingBox();assert.ok(resized.width>moved.width);
    // Exercise native bottom-right resize grip as well as the accessible keyboard path.
    await page.mouse.move(resized.x+resized.width-3,resized.y+resized.height-3);await page.mouse.down();await page.mouse.move(resized.x+resized.width+37,resized.y+resized.height-25,{steps:6});await page.mouse.up();
    assert.ok((await surface.boundingBox()).width>resized.width);
    await page.setViewportSize({width:390,height:650});await page.waitForTimeout(250);const small=await surface.boundingBox();assert.ok(small.x>=0&&small.y>=0&&small.x+small.width<=390&&small.y+small.height<=650);
    await showOptions();await panel.locator('.reset').click();await page.setViewportSize({width:1180,height:900});await page.waitForTimeout(250);assert.equal(Math.round((await surface.boundingBox()).width),460);await panel.locator('.close').click();
  });
  await check('large manual size does not leave an empty flex gap after content collapses or input clears', async () => {
    await open();if(await panel.locator('.mode').inputValue()!=='enhance'){await panel.locator('.mode').selectOption('enhance');await panel.locator('.regenerate').click();await waitReady();}
    await showContext();await showHistory();await expandCard(panel.locator('.context-card'));
    const surface=panel.locator('.panel'),head=panel.locator('.head');await head.focus();
    for(let i=0;i<5;i++)await page.keyboard.press('Alt+Shift+ArrowDown');
    const expanded=await surface.boundingBox();
    await panel.locator('.context-view > summary').click();await panel.locator('.history-view > summary').click();
    if(await panel.locator('.options-section').isVisible())await panel.locator('.options-toggle').click();
    await editor.fill('');await page.waitForTimeout(250);
    const collapsed=await surface.boundingBox();assert.ok(collapsed.height<expanded.height-40,'Content shrink should reduce a formerly tall panel');
    const gap=await panel.locator('.content').evaluate(el=>{const bottom=Math.max(...Array.from(el.children).filter(child=>child.getBoundingClientRect().height>0).map(child=>child.getBoundingClientRect().bottom));return el.getBoundingClientRect().bottom-bottom;});
    assert.ok(gap<=12,`No large empty region between the last content and fixed actions (gap ${gap})`);
    await surface.screenshot({path:fileURLToPath(new URL('../docs/lifecycle-empty-preview.png',import.meta.url))});
    await page.locator('[data-testid=composer]').evaluate(el=>el.style.cssText='position:fixed;bottom:12px;left:12px;width:calc(100vw - 24px);box-sizing:border-box');
    await page.setViewportSize({width:390,height:480});await page.waitForTimeout(200);const action=await apply.boundingBox();
    assert.ok(action.y>=0&&action.y+action.height<=480);assert.ok((await panel.locator('.content').boundingBox()).height>0);
    await page.setViewportSize({width:1180,height:900});await page.locator('[data-testid=composer]').evaluate(el=>el.removeAttribute('style'));await showOptions();await panel.locator('.reset').click();
    await closePanel();await editor.fill(original);
  });
  await check('native question reply field gets quick mode and replacement targets only that field', async () => {
    await page.evaluate(()=>{const card=document.createElement('section');card.setAttribute('data-request-input-activity-root','request-1');card.style.cssText='position:fixed;top:15px;left:35px;width:750px;background:white;padding:12px;z-index:20';card.innerHTML='<p>请选择你的方案</p><div data-request-input-other-row style="display:flex;gap:8px"><input type="text" aria-label="其他答复" style="flex:1;min-width:100px;height:36px"><button type="button">发送</button></div>';document.body.append(card);card.querySelector('input').value='第二个，不过还没有确定';window.questionSubmitted=0;card.querySelector('button').onclick=()=>window.questionSubmitted++;});
    const answer=page.getByRole('textbox',{name:'其他答复'});await answer.focus();await page.waitForTimeout(300);await page.keyboard.press('Control+Shift+Q');await waitReady();assert.equal(await panel.locator('.mode').inputValue(),'reply');
    await page.locator('[data-request-input-activity-root] p').evaluate(el=>el.textContent='另一个问题');await page.waitForTimeout(1100);assert.equal(await apply.isDisabled(),true);
    await panel.locator('.regenerate').click();await waitReady();await apply.click();await page.waitForTimeout(200);assert.equal(await answer.inputValue(),enhanced);assert.equal(await draft(),original);assert.equal(await page.evaluate(()=>window.questionSubmitted),0);
    await panel.locator('.undo').click();await page.waitForTimeout(200);assert.equal(await answer.inputValue(),'第二个，不过还没有确定');await page.locator('[data-request-input-activity-root]').evaluate(el=>el.remove());await editor.focus();await page.waitForTimeout(300);
    // Return to prompt mode for subsequent compatibility checks.
    await open();await panel.locator('.mode').selectOption('enhance');await panel.locator('.close').click();
  });
  await check('textarea hosts also replace and restore multi-line text with input events', async () => {
    await editor.evaluate(el => { window.pmView.destroy(); const area = document.createElement('textarea'); area.className = 'ProseMirror'; area.value = '第一行\n第二行'; el.replaceWith(area); });
    await page.waitForTimeout(300); await open(); await apply.click(); await page.waitForTimeout(160);
    assert.equal(await editor.inputValue(), enhanced); await panel.locator('.undo').click(); await page.waitForTimeout(160); assert.equal(await editor.inputValue(), '第一行\n第二行');
  });
  await check('current saved background is read and used by default; manual refresh remains local', async () => {
    await open();await showHistory();
    assert.equal(await panel.locator('.include-history').isChecked(),true);assert.equal(await panel.locator('.include-history').isEnabled(),true);
    assert.equal(contextReads.at(-1),fixtureThreadId);assert.match(JSON.stringify(requests.at(-1).messages[1]),/上下文测试/);
    assert.match(await panel.locator('.history-preview').inputValue(),/卸载请求已经撤销/);assert.match(await panel.locator('.history-status').innerText(),/不代表完整历史/);
    const before=requests.length,readsBefore=contextReads.length;await panel.locator('.history-read').click();await waitContextRead();
    assert.equal(requests.length,before);assert.equal(contextReads.length,readsBefore+1);
    const afterRefresh=contextReads.length;await panel.locator('.regenerate').click();await waitReady();assert.equal(contextReads.length,afterRefresh+1,'Regeneration refreshes saved context rather than reusing an old snapshot');
    await panel.locator('.close').click();
  });
  await check('context opt-out skips reads and survives chat switches until explicitly enabled', async () => {
    await open();await showHistory();await panel.locator('.include-history').uncheck();
    const readsBefore=contextReads.length;await panel.locator('.regenerate').click();await waitReady();
    assert.equal(contextReads.length,readsBefore);assert.ok(!JSON.stringify(requests.at(-1).messages[1]).includes('上下文测试'));
    await page.locator('[data-testid=composer]').evaluate(el=>el.setAttribute('data-thread-id','aaaaaaaa-bbbb-7ccc-8ddd-eeeeeeeeeeee'));await page.waitForTimeout(1100);
    assert.equal(await panel.locator('.include-history').isChecked(),false);await panel.locator('.regenerate').click();await waitReady();assert.equal(contextReads.length,readsBefore);
    await panel.locator('.close').click();await page.locator('[data-testid=composer]').evaluate((el,id)=>el.setAttribute('data-thread-id',id),fixtureThreadId);await page.waitForTimeout(250);await open();
    await showHistory();await panel.locator('.include-history').check();await panel.locator('.regenerate').click();await waitReady();assert.match(JSON.stringify(requests.at(-1).messages[1]),/上下文测试/);await panel.locator('.close').click();
  });
  await check('unavailable or empty saved context is disclosed while enhancement uses only actual inputs', async () => {
    for(const mode of ['error','empty']){
      contextResponseMode=mode;await open();assert.equal(await panel.locator('.history-alert').isVisible(),true);
      assert.match(await panel.locator('.history-alert').innerText(),/未|没有|无法/);assert.ok(!JSON.stringify(requests.at(-1).messages[1]).includes('上下文测试'));
      assert.equal(await panel.locator('.history-preview').evaluate(el=>el.hidden),true);assert.equal(await draft(),'第一行\n第二行');await panel.locator('.close').click();
    }
    contextResponseMode='normal';await page.locator('[data-testid=composer]').evaluate(el=>el.removeAttribute('data-thread-id'));await page.waitForTimeout(250);
    const readsBefore=contextReads.length;await open();assert.equal(contextReads.length,readsBefore);assert.match(await panel.locator('.history-alert').innerText(),/聊天 ID/);assert.ok(!JSON.stringify(requests.at(-1).messages[1]).includes('上下文测试'));
    await panel.locator('.close').click();await page.locator('[data-testid=composer]').evaluate((el,id)=>el.setAttribute('data-thread-id',id),fixtureThreadId);await page.waitForTimeout(250);
  });
  await check('chat changes during automatic context read discard the result before any model call', async () => {
    contextResponseMode='slow';const before=requests.length;await button.click();await page.waitForTimeout(100);
    await page.locator('[data-testid=composer]').evaluate(el=>el.setAttribute('data-thread-id','aaaaaaaa-bbbb-7ccc-8ddd-eeeeeeeeeeee'));await page.waitForTimeout(1100);
    assert.equal(requests.length,before);assert.equal(await apply.isDisabled(),true);assert.equal(await panel.locator('.history-preview').evaluate(el=>el.hidden),true);
    contextResponseMode='normal';await page.locator('[data-testid=composer]').evaluate(el=>el.removeAttribute('data-thread-id'));await page.waitForTimeout(250);await showHistory();
    const readsBefore=contextReads.length;await panel.locator('.history-read').click();await waitContextRead();assert.equal(contextReads.length,readsBefore);
    await panel.locator('.history-view > summary').click();assert.match(await panel.locator('.history-alert').innerText(),/可靠的聊天 ID/);await panel.locator('.close').click();
    await page.locator('[data-testid=composer]').evaluate((el,id)=>el.setAttribute('data-thread-id',id),fixtureThreadId);await page.waitForTimeout(250);
  });
  await check('automatic context reads can be cancelled without sending a late model request', async () => {
    contextResponseMode='slow';const before=requests.length;await button.click();await page.waitForTimeout(100);
    assert.equal(await panel.locator('.cancel').isVisible(),true);assert.equal(await panel.locator('.copy').isDisabled(),true);assert.equal(await apply.isDisabled(),true);
    await panel.locator('.cancel').click();await page.waitForTimeout(900);assert.equal(requests.length,before);assert.equal(await panel.locator('.history-preview').evaluate(el=>el.hidden),true);
    assert.match(await status.innerText(),/已取消/);assert.equal(await panel.locator('.regenerate').isEnabled(),true);assert.equal(await panel.locator('.include-history').isEnabled(),true);
    contextResponseMode='normal';await panel.locator('.close').click();
  });
  await check('slow source stages stay responsive and report context and model timings separately', async () => {
    contextResponseMode='slow';responseMode='slow';
    await page.evaluate(()=>document.querySelector('#prompt-spark-desktop-button').addEventListener('click',()=>{const started=performance.now();requestAnimationFrame(()=>{window.fixtureFirstReadyMs=performance.now()-started;});},{capture:true,once:true}));
    await button.click();await page.waitForTimeout(100);
    assert.equal(await panel.locator('.panel').isVisible(),true);assert.equal(await preview.evaluate(el=>el.readOnly),true);assert.equal(await apply.isDisabled(),true);
    await waitReady();assert.equal(await preview.evaluate(el=>el.readOnly),false);assert.equal(await panel.locator('.timing-view').isVisible(),true);
    await panel.locator('.timing-view > summary').click();const timing=await panel.locator('.timing-summary').innerText();assert.match(timing,/上下文|对话背景/);assert.match(timing,/模型/);assert.match(timing,/\d/);assert.ok(!timing.includes('上下文测试'));
    const contextSeconds=Number(timing.match(/对话背景\s+([\d.]+)\s+秒/)?.[1]),modelSeconds=Number(timing.match(/模型请求\s+([\d.]+)\s+秒/)?.[1]);
    assert.ok(contextSeconds>=.7,'Report the measured context delay');assert.ok(modelSeconds>=.8,'Report the measured model delay separately');
    const uiMs=await page.evaluate(()=>window.fixtureFirstReadyMs);assert.ok(Number.isFinite(uiMs)&&uiMs>=0);
    console.log(`TIMING ${JSON.stringify({scenario:'delayed synthetic context and model',uiMs:Number(uiMs.toFixed(2)),contextMs:Math.round(contextSeconds*1000),modelMs:Math.round(modelSeconds*1000),stageDurationsRoundedByDisplay:true})}`);
    await panel.locator('.timing-view > summary').click();contextResponseMode='normal';responseMode='normal';await panel.locator('.close').click();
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
