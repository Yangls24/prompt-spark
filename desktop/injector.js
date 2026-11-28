(() => {
  'use strict';
  const KEY = '__PROMPT_SPARK_DESKTOP__', VERSION = '0.5.1';
  if (globalThis[KEY]) return;
  const request = globalThis.__promptSparkDesktopRequest;
  if (typeof request !== 'function') return;
  const spark = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.75 4.5c.15-.45.78-.45.93 0l1.67 4.8 4.8 1.67c.45.16.45.79 0 .94l-4.8 1.67-1.67 4.8c-.15.45-.78.45-.93 0l-1.67-4.8-4.8-1.67c-.45-.15-.45-.78 0-.94l4.8-1.67Z"/><path d="M18.75 3.75v3.5M17 5.5h3.5"/></svg>';
  const composerSelector = '[data-testid="composer"],.composer-surface-chrome,[class*="ComposerLayoutRoot"],[data-composer-placement="thread"],[data-thread-find-composer],[data-prompt-spark-composer],[data-request-input-activity-root]';
  const style = `
:host{all:initial;font:12px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif;--surface:#fff;--surface-soft:#f5f5f5;--ink:#292929;--muted:#737373;--line:#e4e4e4;--hover:#ededed;--pressed:#e5e5e5;--primary:#292929;--on-primary:#fff;--warning:#9b542e;--error:#b64236;color:var(--ink);color-scheme:light}
:host([data-theme=dark]){--surface:#292929;--surface-soft:#313131;--ink:#ececec;--muted:#aaa;--line:#444;--hover:#3a3a3a;--pressed:#424242;--primary:#ededed;--on-primary:#242424;--warning:#e5ad88;--error:#f29a8f;color-scheme:dark}
*{box-sizing:border-box}button,textarea,select{font:inherit}button{cursor:pointer}button:disabled{opacity:.42;cursor:default}button,textarea,select{transition:border-color .12s,background .12s,color .12s}button:focus-visible,textarea:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid #8c9daa;outline-offset:2px}[hidden]{display:none!important}svg{display:block;width:18px;height:18px;pointer-events:none}
.star{display:grid;place-items:center;width:var(--spark-control-size,28px);height:var(--spark-control-size,28px);padding:0;border-radius:50%;color:var(--spark-toolbar-ink,var(--muted));background:transparent;position:relative;border:1px solid transparent}.star:hover,.star[aria-expanded=true]{color:var(--ink);background:var(--hover)}.star:active{background:var(--pressed)}.star:is(:hover,:focus-visible):after{content:'增强提示词';position:absolute;bottom:calc(100% + 9px);left:50%;transform:translateX(-50%);padding:5px 9px;background:#303030;border:1px solid #454545;color:#f5f5f5;font-size:11px;white-space:nowrap;border-radius:7px;box-shadow:0 3px 10px #0002;pointer-events:none}
.panel{position:fixed;pointer-events:auto;z-index:2147483646;display:flex;flex-direction:column;width:460px;max-width:calc(100vw - 24px);max-height:min(var(--spark-height-limit,100000px),calc(100vh - 32px));overflow:hidden;padding:20px;border:1px solid var(--line);border-radius:18px;background:var(--surface);color:var(--ink);box-shadow:0 18px 65px #0003;letter-spacing:normal;text-align:left;resize:both;min-width:min(340px,calc(100vw - 24px));min-height:min(360px,calc(100vh - 32px))}
.head{display:flex;align-items:center;gap:10px;flex:0 0 auto;margin-bottom:16px;cursor:grab;touch-action:none;user-select:none}.head:active{cursor:grabbing}.head:focus-visible{outline:2px solid #8c9daa;outline-offset:3px;border-radius:8px}.mark{display:grid;place-items:center;width:32px;height:32px;flex:0 0 32px;border:1px solid var(--line);border-radius:9px;background:var(--surface-soft)}.head h2{font-size:16px;line-height:1.4;font-weight:620;flex:1;margin:0}.close,.icon-button{display:grid;place-items:center;padding:0;width:32px;height:32px;flex:0 0 32px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--muted)}.close svg,.icon-button svg{width:16px;height:16px}.close:hover,.icon-button:hover{background:var(--hover);color:var(--ink)}
.content :is(button,select,textarea,summary):focus-visible{outline-offset:-2px}select:focus-visible{border-color:#8c9daa}.content{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding-right:3px;flex:1 1 auto}.mode-row{display:flex;align-items:center;gap:8px;margin-bottom:10px}.field{display:block;flex:1;min-width:0;font-size:11px;color:var(--muted)}select{display:block;width:100%;height:36px;margin-top:6px;padding:6px 30px 6px 10px;appearance:none;border:1px solid var(--line);border-radius:8px;background:var(--surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' fill='none' stroke='%23949494' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m3 5 4 4 4-4'/%3E%3C/svg%3E") no-repeat right 10px center;color:var(--ink);font-size:12px}.mode{margin:0;background-color:var(--surface-soft)}.options-toggle{display:flex;align-items:center;gap:5px;min-height:36px;padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:transparent;color:var(--muted);font-size:11px}.options-toggle:hover,.options-toggle[aria-expanded=true]{background:var(--surface-soft);color:var(--ink)}.options-toggle svg{width:13px;height:13px;transition:transform .12s}.options-toggle[aria-expanded=true] svg{transform:rotate(180deg)}
.options-section{padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--surface-soft);margin-bottom:14px}.row{display:flex;gap:12px}.window-options{display:flex;align-items:center;gap:10px;margin-top:9px;font-size:10px;color:var(--muted)}.reset,.link{border:0;background:transparent;color:var(--muted);padding:2px 0;font-size:11px}.reset:hover,.link:hover{color:var(--ink);text-decoration:underline}.mode-help{font-size:11px;color:var(--muted);margin:0 0 8px}
.source-view{font-size:11px;color:var(--muted);margin-bottom:12px}.source-view>summary{cursor:pointer;line-height:24px}.count{float:right;font-size:10px}.original{max-height:100px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0 0;padding:10px 12px;border-radius:8px;border:1px solid var(--line);background:var(--surface-soft);color:var(--muted);font-size:12px}.reply-source,.preview,.context-field{display:block;width:100%;padding:11px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font-size:12px;line-height:1.8;resize:vertical}.reply-source{min-height:64px;max-height:18vh;margin-bottom:12px;background:var(--surface-soft)}.label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:var(--muted);margin-bottom:7px}.badge{font-size:10px;padding:1px 7px;border-radius:5px;background:var(--surface-soft);color:var(--muted)}.preview{min-height:172px;max-height:42vh}.preview[readonly]{color:var(--muted)}
.context-view,.history-view{margin:0;border-bottom:1px solid var(--line);font-size:11px;color:var(--muted)}.context-view>summary,.history-view>summary{cursor:pointer;padding:10px 0;color:var(--ink)}.summary-meta{color:var(--muted);font-size:10px;margin-left:8px;overflow-wrap:anywhere}.has-gap>summary .summary-meta,.attachment-alert,.history-alert{color:var(--warning)}input[type=checkbox]{accent-color:var(--primary);vertical-align:-2px;margin:0 5px 0 0}.attachment-summary,.attachment-alert,.history-alert{font-size:11px;overflow-wrap:anywhere;margin:7px 0}.history-alert{padding:8px 10px;background:var(--surface-soft);border-radius:8px}.context-note,.history-status{font-size:11px;line-height:1.7;overflow-wrap:anywhere;margin:8px 0}.context-list{display:grid;gap:7px;margin:7px 0}.context-card{border:1px solid var(--line);border-radius:8px;padding:9px;min-width:0}.context-card>summary{cursor:pointer;overflow-wrap:anywhere;color:var(--ink)}.context-card[open]{margin-bottom:5px}.context-body{max-height:230px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;margin:7px 0;user-select:text}.context-image{display:block;max-width:100%;max-height:320px;object-fit:contain;margin-top:8px}.context-field{min-height:60px;margin:6px 0 9px;padding:8px;font-size:11px;border-radius:8px;background:var(--surface-soft)}.context-card label{display:block;margin-top:7px;color:var(--ink)}.context-action{border:1px solid var(--line);border-radius:7px;background:var(--surface-soft);color:var(--ink);padding:5px 8px;margin:3px 5px 5px 0;font-size:11px}.context-action:hover{background:var(--hover)}
.bottom{flex:0 0 auto;padding-top:12px}.status,.apply-reason{font-size:11px;line-height:1.6;margin:0 0 10px;overflow-wrap:anywhere;max-height:14vh;overflow:auto;color:var(--muted)}.status:empty{display:none}.status.error{color:var(--error)}.status.pending:after{content:attr(data-elapsed);margin-left:7px;color:var(--muted)}.status.pending:before{content:'';display:inline-block;width:10px;height:10px;vertical-align:-1px;margin-right:7px;border:1.5px solid var(--line);border-top-color:var(--ink);border-radius:50%;animation:spin .8s linear infinite}.actions{display:flex;gap:8px;align-items:center}.btn{display:flex;justify-content:center;align-items:center;gap:5px;min-height:36px;padding:7px 11px;border:1px solid var(--line);border-radius:8px;font-size:12px;line-height:20px;background:var(--surface-soft);color:var(--ink);white-space:nowrap}.btn:hover:enabled{background:var(--hover)}.btn.primary{background:var(--primary);border-color:var(--primary);color:var(--on-primary)}.btn.primary:hover:enabled{background:var(--primary);filter:brightness(.92)}.apply{flex:1}.regenerate.primary{flex:1}.regenerate.primary~.apply{flex:0 1 auto}.btn svg{width:14px;height:14px}.footer{display:flex;justify-content:space-between;align-items:center;gap:8px;color:var(--muted);font-size:10px;line-height:1.6;margin-top:9px}.options-summary{text-align:right}.timing-view{font-size:10px;color:var(--muted);margin:7px 0 0}.timing-view>summary{cursor:pointer}.timing-summary{margin:5px 0 0;line-height:1.6;overflow-wrap:anywhere}
.toast{position:fixed;pointer-events:auto;z-index:2147483646;bottom:22px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:16px;max-width:calc(100vw - 24px);padding:10px 14px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);box-shadow:0 6px 30px #0002;font-size:12px}.toast .link{color:var(--ink)}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
@keyframes spin{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}@media(max-width:400px){.panel{padding:16px}.actions{gap:6px}.btn{font-size:11px;padding:7px 8px}.window-options{flex-wrap:wrap;gap:4px 10px}}
`;
  const host = document.createElement('div'); host.id = 'prompt-spark-desktop-panel';
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483646';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${style}</style><section class="panel" hidden role="dialog" aria-label="增强提示词" aria-modal="false">
<div class="head" tabindex="0" title="拖动移动；方向键移动；Alt＋方向键调整大小；双击复位"><span class="mark">${spark}</span><h2>增强提示词</h2><button class="close" type="button" aria-label="关闭" title="关闭（Esc）"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button></div>
<div class="content"><div class="mode-row"><label class="field"><span class="sr-only">优化模式</span><select class="mode"><option value="enhance">增强提示词</option><option value="reply">快速优化答复</option></select></label><button type="button" class="options-toggle" aria-expanded="true" aria-controls="spark-options">选项<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></button></div>
<div class="options-section" id="spark-options"><div class="row"><label class="field">使用场景<select class="scene"><option value="auto">自动识别</option><option value="general">通用</option><option value="writing">写作表达</option><option value="coding">编程开发</option><option value="learning">学习理解</option><option value="analysis">分析研究</option></select></label><label class="field">增强程度<select class="strength"><option value="concise">轻量补充</option><option value="balanced" selected>适度增强</option><option value="detailed">更完整</option></select></label></div><div class="window-options"><button class="reset" type="button" aria-label="重置窗口位置和大小">复位窗口</button><span>拖动标题移动 · 右下角缩放</span></div></div>
<p class="mode-help" hidden>保留你的原意，只整理表达，不补充信息。</p><details class="source-view"><summary>原始输入<span class="count"></span></summary><p class="original"></p></details><textarea class="reply-source" hidden aria-label="准备回复 GPT 的文字" placeholder="输入或粘贴准备回复的文字，再点“优化预览”。"></textarea><label class="label" for="spark-desktop-preview"><span>优化结果</span><span class="badge result-state" title="草稿及已勾选的参考内容发送至你配置的模型 API">等待优化</span></label><textarea class="preview" id="spark-desktop-preview" spellcheck="false" placeholder="优化后的文字将显示在这里"></textarea>
<details class="context-view"><summary>附件与注释<span class="summary-meta context-summary-text">无附件 · 可补充</span></summary><label><input class="include-attachments" type="checkbox" checked> 结合附件与注释（发送至配置的模型 API）</label><div class="attachment-summary"></div><p class="context-note">仅查看、刷新和补充不会调用模型。支持图片和 UTF-8 文本；PDF／Word 请补充文本或截图。单文件 ≤ 4 MiB，合计 ≤ 12 MiB，最多发送 8 项。</p><div class="context-list"></div><button type="button" class="context-action refresh-attachments">刷新查看</button><button type="button" class="context-action add-attachments">补充文件／图片</button></details><p class="attachment-alert" role="status" hidden></p><input class="attachment-files" type="file" multiple hidden><input class="attachment-replacement" type="file" hidden>
<details class="history-view"><summary>当前对话上下文<span class="summary-meta history-summary">自动引用 · 等待读取</span></summary><label><input class="include-history" type="checkbox" checked> 自动读取并引用此聊天背景（发送至配置的模型 API）</label><p>只读取当前输入框所属聊天在本机保存的最近最多 4 轮，不调用原生侧聊天，不包含工具输出或内部推理。</p><button class="context-action history-read" type="button">刷新对话背景</button><p class="history-status" role="status">增强时自动读取实际可获取的背景；可展开核对内容及范围，也可取消勾选。</p><textarea class="context-field history-preview" readonly hidden aria-label="实际读取的对话上下文" style="height:160px"></textarea></details><p class="history-alert" role="status" hidden></p></div>
<div class="bottom"><p class="status" role="status" aria-live="polite"></p><p class="apply-reason" role="status" hidden></p><div class="actions"><button class="btn regenerate" type="button">优化预览</button><button class="btn copy" type="button" disabled>复制</button><button class="btn apply" type="button" disabled>替换草稿</button><button class="btn cancel" type="button" hidden>取消优化</button></div><div class="footer"><span>替换后不会发送 · 支持撤销</span><span class="options-summary">自动识别 · 适度增强</span></div><details class="timing-view" hidden><summary>本次耗时<span class="timing-total"></span></summary><p class="timing-summary"></p></details></div></section>
<div class="toast" role="status" hidden><span></span><button class="link undo" type="button">撤销替换</button><button class="icon-button dismiss" type="button" aria-label="关闭提示"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button></div>`;
  document.documentElement.append(host);
  const $ = selector => root.querySelector(selector);
  const panel = $('.panel'), preview = $('#spark-desktop-preview');
  const triggerHost = document.createElement('span'); triggerHost.id = 'prompt-spark-desktop-button';
  triggerHost.style.cssText = 'display:none;flex:0 0 auto;align-items:center;align-self:center;vertical-align:middle;margin:0 4px 0 0;position:relative;z-index:10';
  const triggerRoot = triggerHost.attachShadow({ mode: 'open' });
  triggerRoot.innerHTML = `<style>${style}</style><button type="button" class="star" aria-label="增强提示词" aria-expanded="false">${spark}</button>`;
  const trigger = triggerRoot.querySelector('button');
  let editor = null, composer = null, snapshot = null, previous = null, pending = null, ready = false, writing = false;
  let destroyed = false, discoveryTimer = null, positionFrame = 0, requestNumber = 0, placementReady = false;
  let manualPosition = false, moving = null, resizingPanel = false;
  let contextReadNumber = 0, contextItems = [], replacementTarget = null, contextScope = null, scopeEditor = null;
  const fileReplacements = new Map(), annotationSupplements = new Map();
  let historyPending = null, historyData = null, historyWaiter = null, historyTimer = null;
  let historyFailure = '', historyAttempted = false, activeTiming = null, uiReadyMs = 0;
  let sourceState = null, sourceRevision = 0, activeGeneration = null;
  const disposers = [];
  function on(node, name, callback, options) { node.addEventListener(name, callback, options); disposers.push(() => node.removeEventListener(name, callback, options)); }
  function route() { return location.pathname + location.search + location.hash; }
  function isTextControl(el) { return el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement; }
  function questionIdentity() {
    const question = editor?.closest('[data-request-input-activity-root]');
    return question ? JSON.stringify({ text: question.textContent, selected: [...question.querySelectorAll('[aria-checked="true"],input:checked')].map(el => [el.getAttribute('aria-label'), el.getAttribute('value')]) }) : null;
  }
  function conversationKey(el) {
    const parts = [];
    const nativeId = getComposerThreadIdentity(el.closest(composerSelector));
    if (nativeId) parts.push(`native-thread:${nativeId}`);
    for (let node = el, level = 0; node && level < 14; node = node.parentElement, level++) {
      for (const name of ['data-thread-id', 'data-conversation-id', 'data-above-composer-conversation-id', 'data-app-shell-active-page', 'data-request-input-activity-root']) {
        if (node.hasAttribute(name)) parts.push(`${name}:${node.getAttribute(name)}`);
      }
    }
    return parts.join('|');
  }
  function domText(el) {
    if (isTextControl(el)) return el.value;
    function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) return node.nodeValue;
      if (node.nodeType !== Node.ELEMENT_NODE) return '';
      if (node.tagName === 'BR') return node.classList.contains('ProseMirror-trailingBreak') ? '' : '\n';
      if (node.childNodes.length === 1 && node.firstChild.nodeName === 'BR') return '';
      let text = '', previousBlock = false, hasPrevious = false;
      for (const child of node.childNodes) {
        const block = child.nodeType === Node.ELEMENT_NODE && /^(P|DIV|LI|H[1-6])$/.test(child.tagName);
        if (hasPrevious && (block || previousBlock)) text += '\n';
        text += walk(child); hasPrevious = true; previousBlock = block;
      }
      return text;
    }
    return walk(el).replace(/\r\n/g, '\n');
  }
  function read(el) {
    if (isTextControl(el)) return el.value;
    // ProseMirror's canonical document avoids browser-dependent innerText paragraph gaps.
    const doc = el.pmViewDesc?.node;
    if (doc?.type?.name === 'doc' && typeof doc.textBetween === 'function' && !hasSpecialContent(el)) return doc.textBetween(0, doc.content.size, '\n', leaf => leaf.type.name === 'hard_break' ? '\n' : '');
    return domText(el);
  }
  function visible(el) { const r = el.getBoundingClientRect(); return r.width > 80 && r.height > 16 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && !el.closest('[hidden],[inert],[aria-hidden="true"]'); }
  function eligible(el) { return el instanceof Element && !host.contains(el) && !triggerHost.contains(el) && !el.disabled && !el.readOnly && visible(el) && el.closest(composerSelector) && !el.closest('[data-app-shell-active-page="false"]'); }
  function findEditor() {
    const candidates = [...document.querySelectorAll('textarea,[contenteditable="true"],[contenteditable="plaintext-only"],[data-request-input-other-row] input:not([type]),[data-request-input-other-row] input[type="text"]')].filter(eligible);
    const focused = candidates.find(el => el === document.activeElement || el.contains(document.activeElement));
    if (focused) return focused;
    if (!panel.hidden && candidates.includes(editor)) return editor;
    const question = candidates.filter(el => el.closest('[data-request-input-activity-root]'));
    if (question.length === 1) return question[0];
    return candidates.length === 1 ? candidates[0] : null;
  }
  function takeSnapshot() {
    return { editor, composer, text: read(editor), html: isTextControl(editor) ? null : editor.innerHTML, attachments: attachmentFingerprint(), question: questionIdentity(), route: route(), conversation: conversationKey(editor) };
  }
  function matches(saved) {
    return !!saved && saved.editor.isConnected && saved.composer.isConnected && saved.route === route() &&
      editor === saved.editor && composer === saved.composer && eligible(saved.editor) && conversationKey(saved.editor) === saved.conversation && read(saved.editor) === saved.text &&
      (saved.html === null || saved.editor.innerHTML === saved.html) && saved.attachments === attachmentFingerprint() && saved.question === questionIdentity();
  }
  function sameSource(a, b) {
    return a === b || !!a && !!b && ['editor','composer','text','html','attachments','question','route','conversation','mode','replyText'].every(key => a[key] === b[key]);
  }
  function currentSource() {
    if (!editor?.isConnected || !composer?.isConnected) return null;
    return { ...takeSnapshot(), mode: $('.mode').value, replyText: $('.mode').value === 'reply' ? $('.reply-source').value : null };
  }
  function updateSourceLabels(source = currentSource()) {
    const text = source?.mode === 'reply' ? source.replyText : source?.text || '';
    $('.original').textContent = source?.text || '还没有输入内容';
    $('.count').textContent = `${text.length.toLocaleString()} 字符`;
  }
  function syncSource({ force = false, message = '当前草稿、附件或聊天已变化，请重新增强后再替换。' } = {}) {
    let next = currentSource();
    // An edited reply in the panel belongs only to the composer it was prepared for.
    if (next?.mode === 'reply' && sourceState && ['editor','text','html','question','route','conversation'].some(key => next[key] !== sourceState[key])) {
      $('.reply-source').value = next.text; next = currentSource();
    }
    if (!force && sameSource(sourceState, next)) return false;
    cancel(); sourceRevision++; contextReadNumber++; sourceState = next; snapshot = null; ready = false;
    preview.value = ''; preview.scrollTop = 0;
    activeTiming = null; $('.timing-view').hidden = true; $('.timing-total').textContent = ''; $('.timing-summary').textContent = '';
    historyData = null; historyFailure = ''; historyAttempted = false;
    $('.history-preview').value = ''; $('.history-preview').hidden = true;
    $('.history-status').textContent = '增强时会读取当前聊天；不会沿用旧输入的读取状态。';
    updateSourceLabels(next);
    const text = next?.mode === 'reply' ? next.replyText : next?.text || '';
    showStatus(text.trim() ? message : '当前输入为空；可查看附件与注释，写下文字后再增强。');
    schedulePosition();
    return true;
  }
  function observeSourceMutations(records) {
    if (writing || !editor?.isConnected) return;
    if (records.some(record => record.target === editor || editor.contains(record.target))) {
      // Mutation records preserve A→B→A edits even when final text equals the old draft.
      syncSource({ force: true });
      reconcileToast(true);
    }
  }
  function flushSourceMutations() { observeSourceMutations(observer.takeRecords()); }
  function generationIsCurrent(job) {
    flushSourceMutations();
    if (!job || activeGeneration !== job || pending !== job.id || job.revision !== sourceRevision) return false;
    if (!sameSource(job.source, currentSource()) || !matches(job.snapshot)) { syncSource({ force: true }); return false; }
    return true;
  }
  function hasSpecialContent(el) {
    if (isTextControl(el)) return false;
    if (el.querySelector('[contenteditable="false"],img,video,audio,pre,blockquote,ul,ol,table,[data-type="mention"]')) return true;
    let special = false;
    el.pmViewDesc?.node?.descendants(node => {
      if (node.isInline && !node.isText && node.type.name !== 'hard_break') special = true;
    });
    return special;
  }
  function showStatus(message, error = false) {
    $('.status').textContent = message; $('.status').classList.toggle('error', error);
    updateButtons();
  }
  function replacementReason() {
    if (writing) return '正在写入草稿，请稍候。';
    if (pending) return '正在读取附件或增强，请稍候。';
    if (!ready) return '增强成功后才能替换草稿。';
    if (!preview.value.trim()) return '预览内容为空，请填写后再替换。';
    if (!matches(snapshot)) return '当前草稿、附件或聊天已变化，请重新增强后再替换。';
    if (hasSpecialContent(snapshot.editor)) return '输入框含内嵌图片、引用或结构化内容。为避免丢失这些内容，暂不能一键替换；请复制增强稿后，仅替换草稿中的文字。输入框外的普通附件不影响替换。';
    return '';
  }
  function updateButtons() {
    const reason = replacementReason();
    const busy = !!pending || !!historyPending, outdated = ready && snapshot && !matches(snapshot);
    $('.apply').disabled = !!reason;
    $('.apply').title = reason || '只替换文字，保留输入框外的附件，不会发送';
    $('.apply-reason').textContent = reason; $('.apply-reason').hidden = !reason || !ready || $('.status').textContent === reason;
    $('.copy').disabled = busy || writing || !preview.value.trim();
    $('.copy').classList.toggle('primary', ready && !!reason && !outdated && !$('.copy').disabled);
    $('.copy').title = outdated || !ready ? '复制当前预览；它尚未按最新输入更新' : '复制当前优化结果';
    const hasInput = !!($('.mode').value === 'reply' ? $('.reply-source').value : editor?.isConnected ? read(editor) : '').trim();
    $('.regenerate').disabled = busy || writing || !hasInput;
    $('.regenerate').classList.toggle('primary', !ready || outdated);
    $('.apply').classList.toggle('primary', !reason);
    $('.regenerate').textContent = busy ? '处理中' : preview.value ? '重新优化' : '优化预览';
    $('.cancel').hidden = !busy;
    $('.cancel').textContent = historyPending ? '取消读取' : '取消优化';
    $('.history-read').disabled = !!historyPending || writing;
    $('.include-history').disabled = writing;
    $('.history-summary').textContent = !$('.include-history').checked ? '已关闭' : historyPending ? '正在读取…' : historyFailure ? '未读取 · 本次未引用' : historyData?.messages.length ? `已读取 ${historyData.messages.length} 条 · 范围有限` : historyAttempted ? '无可用背景 · 本次未引用' : '自动引用 · 等待读取';
    $('.history-alert').hidden = !$('.include-history').checked || !historyAttempted || !!historyPending || (!historyFailure && !!historyData?.messages.length);
    $('.history-alert').textContent = historyFailure ? `上下文未读取：${historyFailure} 本次仅使用草稿及已选附件。` : '当前没有可获取的已完成对话背景，本次仅使用草稿及已选附件。';
    $('.history-view').classList.toggle('has-gap', !!historyFailure && $('.include-history').checked);
    preview.readOnly = busy;
    preview.setAttribute('aria-busy', String(busy));
    $('.result-state').textContent = busy ? historyPending ? '读取背景中' : '正在优化' : outdated || (!ready && preview.value) ? '待重新优化' : ready ? reason ? '仅可复制' : '可编辑' : '等待优化';
    $('.status').classList.toggle('pending', busy);
    $('.options-summary').textContent = $('.mode').value === 'reply' ? '保留原意 · 仅整理表达' : `${$('.scene').selectedOptions[0].textContent} · ${$('.strength').selectedOptions[0].textContent}`;
  }
  function send(payload) { try { request(JSON.stringify(payload)); } catch { if (historyPending) finishHistory({ requestId: historyPending, error: '辅助程序连接已断开。' }); pending = null; ready = false; panel.setAttribute('aria-busy', 'false'); updateButtons(); showStatus('辅助程序连接已断开，请从 Prompt Spark 入口重新启动。', true); } }
  function cancel() {
    activeGeneration = null;
    if (pending) send({ type: 'CANCEL', requestId: pending });
    if (historyPending) { send({ type: 'CANCEL', requestId: historyPending }); historyFailure = '已取消读取；重新优化时会再次尝试。'; $('.history-status').textContent = historyFailure; }
    historyPending = null;
    clearTimeout(historyTimer); historyTimer = null;
    const waiter = historyWaiter; historyWaiter = null;
    pending = null; waiter?.resolve(null); panel.setAttribute('aria-busy', 'false'); updateButtons();
  }
  function renderTiming() {
    if (!activeTiming) return;
    const elapsed = Math.round(performance.now() - activeTiming.started), format = n => `${(Math.max(0, n) / 1000).toFixed(2)} 秒`;
    $('.timing-view').hidden = false;
    $('.timing-total').textContent = ` · ${format(elapsed)}`;
    $('.timing-summary').textContent = [['界面就绪', activeTiming.uiMs], ['附件读取', activeTiming.attachmentMs], ['对话背景', activeTiming.contextMs], ['配置读取', activeTiming.configMs], ['模型请求', activeTiming.modelMs]].filter(([,v]) => Number.isFinite(v)).map(([label,value])=>`${label} ${format(value)}`).join(' · ') + '。附件与背景并行读取；模型请求含网络及服务处理，不能据此拆分服务端耗时。';
  }
  function readHistory(automatic = false) {
    historyData = null; historyFailure = ''; historyAttempted = true;
    $('.history-preview').value = ''; $('.history-preview').hidden = true;
    historyPending = `${Date.now()}-${++requestNumber}`;
    $('.history-status').textContent = '正在读取当前聊天的有限保存记录；不会创建侧聊天。'; updateButtons();
    const promise = new Promise(resolve => { historyWaiter = { resolve, automatic, started: performance.now(), revision: sourceRevision, source: currentSource() }; });
    const id = historyPending;
    historyTimer = setTimeout(() => { if (historyPending === id) { send({type:'CANCEL',requestId:id}); finishHistory({requestId:id,error:'读取超时，请重试或关闭背景引用。'}); } }, 22000);
    send({type:'READ_CONTEXT',requestId:id});
    return promise;
  }
  function finishHistory(message) {
    flushSourceMutations();
    if (message?.requestId !== historyPending) return;
    if (!historyWaiter || historyWaiter.revision !== sourceRevision || !sameSource(historyWaiter.source, currentSource())) { syncSource({ force: true }); return; }
    const waiter = historyWaiter; historyWaiter = null; historyPending = null; clearTimeout(historyTimer); historyTimer = null;
    if (activeTiming && waiter) {
      activeTiming.contextMs = message.result?.timings?.contextMs ?? message.timings?.contextMs ?? performance.now()-waiter.started;
      for (const key of ['startupMs','metadataMs','turnsMs']) { const value=(message.result?.timings || message.timings || {})[key]; if(Number.isFinite(value))activeTiming[key]=value; }
    }
    if (message.error) { historyData = null; historyFailure = message.error; $('.history-status').textContent = message.error; }
    else if (message.result?.contextId && Array.isArray(message.result.messages)) {
      historyData = message.result; historyFailure = '';
      $('.history-status').textContent = historyData.scope;
      $('.history-preview').value = historyData.messages.map(item => `${item.role === 'user' ? '用户' : '助手'}：${item.text}`).join('\n\n');
      $('.history-preview').hidden = !historyData.messages.length;
    } else { historyData = null; historyFailure = '本机接口没有返回有效的对话背景。'; $('.history-status').textContent = historyFailure; }
    if (!waiter?.automatic) showStatus(historyFailure || (historyData?.messages.length ? '背景已刷新；重新优化后用于结果。' : '没有可读取的已完成对话背景。'), !!historyFailure);
    updateButtons(); schedulePosition(); waiter?.resolve(historyData);
  }
  function stale() { if (!writing) syncSource(); }
  // Scope is the active composer only. Never scrape messages, other chats, or arbitrary file paths.
  const attachmentSelector = '[data-attachment],.composer-attachment-surface,[data-testid*="attachment"]';
  function attachmentNodes() { return composer ? [...composer.querySelectorAll(attachmentSelector)].filter(node => !node.parentElement?.closest(attachmentSelector)) : []; }
  function composerImages() { return composer ? [...composer.querySelectorAll('img')].filter(img => img.closest(attachmentSelector) || editor?.contains(img)) : []; }
  function currentFiles() { return composer ? [...composer.querySelectorAll('input[type=file]')].flatMap(input => [...(input.files || [])]) : []; }
  function attachmentFingerprint() {
    const records = readComposerContext(composer);
    const readable = item => item.file instanceof File || typeof item.text === 'string' || (item.kind === 'annotation' && !item.reason);
    const semanticNodes = new Set(records.filter(readable).map(item => item.node));
    // File objects are immutable. Identity catches a newly supplied file even when its
    // name, size and timestamp match, without reading or caching its bytes here.
    const identities = attachmentFingerprint.fileIds ||= new WeakMap();
    function fileKey(file) {
      if (!identities.has(file)) identities.set(file, attachmentFingerprint.nextFileId = (attachmentFingerprint.nextFileId || 0) + 1);
      return [identities.get(file), file.name, file.size, file.lastModified, file.type];
    }
    function semanticKey(item) {
      if (item.file instanceof File) return ['file', fileKey(item.file)];
      if (item.kind === 'annotation' && !item.reason) return ['annotation', item.sourceId, item.quote, item.comment];
      if (typeof item.text === 'string') {
        // A native name or explicit filename is meaningful; a fallback label may
        // contain upload progress or other presentation text unrelated to the body.
        const explicitName = item.node?.getAttribute('data-filename') || item.node?.getAttribute('aria-label');
        const name = explicitName || (item.name !== item.node?.textContent.trim() ? item.name : null);
        return ['text', name, item.text];
      }
      return [item.sourceId, item.name, item.quote, item.comment, item.text, item.reason, item.declaredCount];
    }
    return JSON.stringify({ images: composerImages().map(img => img.currentSrc || img.src), nodes: attachmentNodes().filter(node => ![...semanticNodes].some(semantic => semantic === node || node.contains(semantic))).map(node => node.textContent), native: records.map(semanticKey), files: [...currentFiles(), ...($('.attachment-files').files || [])].map(fileKey), replacements: [...fileReplacements].map(([key,file]) => [key, fileKey(file)]), supplements: [...annotationSupplements] });
  }
  function fileDataUrl(file) { return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('无法读取文件')); reader.readAsDataURL(file); }); }
  async function collectAttachments() {
    const items = [], seen = new Set();
    let total = 0;
    function add(item) {
      if (items.length >= 80) throw new Error('查看条目超过 80 个，请减少附件与注释。');
      if (item.dataUrl?.length > 5.6 * 1024 * 1024) throw new Error('单张图片超过 4 MiB，请压缩后重试。');
      total += item.dataUrl ? item.dataUrl.length * .75 : (item.text?.length || 0) * 3;
      if (total > 12 * 1024 * 1024) throw new Error('附件合计超过 12 MiB，请减少后重试。');
      items.push(item);
    }
    for (const img of composerImages()) {
      const src = img.currentSrc || img.src;
      if (seen.has(src)) continue; seen.add(src);
      const name = (img.alt || `当前图片 ${items.length + 1}`).slice(0, 200);
      if (/^data:image\/(png|jpeg|webp|gif);base64,/i.test(src)) add({ name, type: 'image', dataUrl: src });
      else if (src.startsWith('blob:') && img.complete && img.naturalWidth) {
        try { const canvas = document.createElement('canvas'); canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; canvas.getContext('2d').drawImage(img, 0, 0); add({ name, type: 'image', dataUrl: canvas.toDataURL('image/png') }); }
        catch { add({ name, type: 'unavailable', reason: '图片预览无法导出，请在增强面板补充原图。' }); }
      } else add({ name, type: 'unavailable', reason: '图片未加载或预览地址不可安全读取，请补充原图。' });
    }
    async function addFile(file, metadata = {}) {
      const key = `${file.name}:${file.size}:${file.lastModified}`; if (seen.has(key)) return; seen.add(key);
      const name = file.name.slice(0, 200);
      const push = item => add({ ...item, kind: 'file', ...metadata });
      if (file.size > 4 * 1024 * 1024) { push({ name, type: 'unavailable', reason: '文件超过 4 MiB，未读取。' }); return; }
      try {
        if (/^image\/(png|jpeg|webp|gif)$/.test(file.type)) push({ name, type: 'image', dataUrl: await fileDataUrl(file) });
        else if (/\.(txt|md|csv|json|log|yaml|yml|xml|html|js|ts|py|css)$/i.test(name) || file.type.startsWith('text/')) {
          const text = await file.text();
          if (text.length > 60000 || text.includes('\uFFFD') || text.includes('\0')) push({ name, type: 'unavailable', reason: '文本超过 60,000 字符或编码无法辨认，请提供较短的 UTF-8 文本。' });
          else push({ name, type: 'text', text });
        } else push({ name, type: 'unavailable', reason: '此格式尚不能读取（包括 PDF、Word）；请补充文本或截图。' });
      } catch { push({ name, type: 'unavailable', reason: '文件读取失败，请重新选择。' }); }
    }
    const files = [...currentFiles(), ...($('.attachment-files').files || [])];
    for (const entry of readComposerContext(composer)) {
      if (entry.kind === 'annotation') {
        const supplement = annotationSupplements.get(entry.sourceId);
        if (entry.reason && !supplement) add({ ...entry, node: undefined, type: 'unavailable' });
        else {
          const quote = supplement?.quote ?? entry.quote, comment = supplement?.comment ?? entry.comment;
          const text = `选中文字：\n${quote || '未提供选中文字'}\n\n用户注释：\n${comment || '未填写注释（仅选中了文字）'}`;
          if (text.length > 60000) add({ name: entry.name, kind: 'annotation', sourceId: entry.sourceId, type: 'unavailable', reason: '注释与选中文字合计超过 60,000 字符，请缩短后补充。' });
          else add({ name: entry.name, kind: 'annotation', sourceId: entry.sourceId, type: 'text', text, quote, comment, supplemented: !!supplement });
        }
      } else if (fileReplacements.has(entry.sourceId)) await addFile(fileReplacements.get(entry.sourceId), { sourceId: entry.sourceId, originalName: entry.name, supplemented: true });
      else if (entry.file) await addFile(entry.file, { sourceId: entry.sourceId });
      else if (typeof entry.text === 'string') {
        if (entry.text.length > 60000) add({ name: entry.name, type: 'unavailable', kind: 'file', sourceId: entry.sourceId, reason: '文本超过 60,000 字符，请补充较短文本。' });
        else add({ name: entry.name, type: 'text', kind: 'file', sourceId: entry.sourceId, text: entry.text });
      } else if (!files.some(file => entry.name === file.name)) add({ name: entry.name, type: 'unavailable', kind: 'file', sourceId: entry.sourceId, reason: '客户端只提供了附件条目，未向面板提供可读取的原文件，无法读取正文；尚不能确认原文件是否仍在磁盘。请在此补充原文件。' });
    }
    for (const file of files) await addFile(file);
    return items;
  }
  function renderContext(items) {
    const gaps = items.filter(item => item.type === 'unavailable'), enabled = $('.include-attachments').checked;
    $('.attachment-summary').textContent = `${enabled ? '增强时将发送' : '仅本地查看，未勾选发送'}：${items.filter(item => item.type === 'image').length} 张图片、${items.filter(item => item.type === 'text' && item.kind !== 'annotation').length} 份文本、${items.filter(item => item.kind === 'annotation' && item.type === 'text').length} 项注释。${gaps.length ? `${gaps.length} 项无法读取，请展开查看缺口。` : ''}`;
    $('.context-summary-text').textContent = items.length ? `${items.length} 项${gaps.length ? ` · ${gaps.length} 项未读取` : ''} · ${enabled ? '将发送至模型 API' : '仅本地查看'}` : '无附件 · 可补充';
    $('.context-view').classList.toggle('has-gap', !!gaps.length);
    $('.attachment-alert').hidden = !gaps.length;
    $('.attachment-alert').textContent = gaps.length ? `${gaps.length} 项附件／注释内容未读取，可展开补充；优化结果不会包含未读取的正文。` : '';
    const list = $('.context-list'), opened = new Set([...list.children].filter(card => card.open).map(card => card._sparkSourceId)); list.replaceChildren();
    function body(card, label, text) { const heading = document.createElement('p'); heading.className = 'context-note'; heading.textContent = label; const pre = document.createElement('pre'); pre.className = 'context-body'; pre.textContent = text; card.append(heading, pre); }
    function action(card, label, fn) { const button = document.createElement('button'); button.type = 'button'; button.className = 'context-action'; button.textContent = label; button.addEventListener('click', fn); card.append(button); }
    if (!items.length) { const empty = document.createElement('p'); empty.textContent = '当前输入区没有可识别的附件或注释。可在此补充原文件。'; list.append(empty); }
    for (const item of items) {
      const card = document.createElement('details'); card.className = 'context-card'; card.dataset.kind = item.kind || 'file'; card._sparkSourceId = item.sourceId || item.name; card.open = opened.has(card._sparkSourceId);
      const summary = document.createElement('summary'); summary.textContent = `${item.name} · ${item.type === 'unavailable' ? '内容未读取' : item.supplemented ? '已读取补充内容' : '可查看内容'}`; card.append(summary);
      if (item.originalName) body(card, '对应的原附件', item.originalName);
      if (item.kind === 'annotation' && item.type === 'text') { body(card, '选中文字', item.quote || '未提供选中文字'); body(card, '用户注释', item.comment || '未填写注释（仅选中了文字）'); }
      else if (item.type === 'text') body(card, '附件正文', item.text || '（空文件）');
      else if (item.type === 'image') { const img = document.createElement('img'); img.className = 'context-image'; img.src = item.dataUrl; img.alt = item.name; card.append(img); }
      else body(card, item.kind === 'annotation' ? '注释缺口' : '原文件读取情况', item.reason);
      if (item.type === 'unavailable' && item.kind === 'annotation') {
        const quoteLabel = document.createElement('label'); quoteLabel.textContent = '补充选中文字（可选）'; const quote = document.createElement('textarea'); quote.className = 'context-field'; quote.maxLength = 60000; quote.setAttribute('aria-label', `${item.name}：补充选中文字`); quoteLabel.append(quote);
        const commentLabel = document.createElement('label'); commentLabel.textContent = '补充注释正文'; const comment = document.createElement('textarea'); comment.className = 'context-field'; comment.maxLength = 60000; comment.setAttribute('aria-label', `${item.name}：补充注释正文`); commentLabel.append(comment); card.append(quoteLabel, commentLabel);
        action(card, '保存注释补充', () => { if (!quote.value.trim() && !comment.value.trim()) { showStatus('请先填写注释正文或选中文字。'); return; } annotationSupplements.set(item.sourceId, { quote: quote.value, comment: comment.value }); invalidateContext(); refreshContext(); });
      } else if (item.sourceId && item.kind !== 'annotation') action(card, '补充／更换此原文件', () => { replacementTarget = item.sourceId; $('.attachment-replacement').click(); });
      if (item.supplemented && item.sourceId) action(card, '移除补充', () => { fileReplacements.delete(item.sourceId); annotationSupplements.delete(item.sourceId); invalidateContext(); refreshContext(); });
      list.append(card);
    }
  }
  function invalidateContext() { cancel(); ready = false; showStatus('附件或注释已更新，查看后请重新增强。'); updateButtons(); }
  async function refreshContext() {
    const number = ++contextReadNumber, target = editor, fingerprint = attachmentFingerprint();
    try {
      const items = await collectAttachments();
      if (number !== contextReadNumber || target !== editor || fingerprint !== attachmentFingerprint()) return null;
      contextItems = items; renderContext(items); schedulePosition(); return items;
    } catch (error) { if (number === contextReadNumber) { contextItems = []; renderContext([]); $('.context-summary-text').textContent = '读取失败'; $('.context-view').classList.add('has-gap'); $('.attachment-summary').textContent = error.message; showStatus(error.message, true); } return null; }
  }
  const colorProbe = document.createElement('canvas'); colorProbe.width = colorProbe.height = 1;
  const colorContext = colorProbe.getContext('2d', { willReadFrequently: true });
  function syncAppearance(action) {
    let dark = matchMedia('(prefers-color-scheme:dark)').matches;
    if (colorContext) for (let node = composer; node; node = node.parentElement) {
      colorContext.clearRect(0, 0, 1, 1); colorContext.fillStyle = getComputedStyle(node).backgroundColor; colorContext.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = colorContext.getImageData(0, 0, 1, 1).data;
      if (a > 64) { dark = .2126 * r + .7152 * g + .0722 * b < 128; break; }
    }
    host.dataset.theme = triggerHost.dataset.theme = dark ? 'dark' : 'light';
    triggerHost.style.setProperty('--spark-control-size', `${Math.max(28, Math.min(36, Math.round(action.getBoundingClientRect().height)))}px`);
    const reference = [...composer.querySelectorAll('button')].find(button => button !== action && button.getBoundingClientRect().height >= 20);
    if (reference) triggerHost.style.setProperty('--spark-toolbar-ink', getComputedStyle(reference).color);
  }
  function position() {
    positionFrame = 0;
    if (!placementReady || !editor?.isConnected || !visible(editor)) {
      triggerHost.hidden = true; triggerHost.style.display = 'none'; stale();
      if (!panel.hidden) { if (!manualPosition) { const r = panel.getBoundingClientRect(); panel.style.left = `${(innerWidth-r.width)/2}px`; panel.style.top = `${(innerHeight-r.height)/2}px`; } clampPanel(); }
      return;
    }
    triggerHost.hidden = false; triggerHost.style.display = 'inline-flex';
    const r = editor.getBoundingClientRect();
    const own = trigger.getBoundingClientRect(), surface = composer.getBoundingClientRect();
    const overlaps = [...composer.querySelectorAll('button')].some(button => {
      const other = button.getBoundingClientRect();
      return other.width > 0 && other.height > 0 && Math.min(own.right, other.right) - Math.max(own.left, other.left) > .5 && Math.min(own.bottom, other.bottom) - Math.max(own.top, other.top) > .5;
    });
    triggerHost.style.visibility = overlaps || own.left < surface.left || own.right > surface.right || own.top < 0 || own.bottom > innerHeight ? 'hidden' : 'visible';
    if (!panel.hidden && !manualPosition) {
      const rect = panel.getBoundingClientRect(), button = triggerHost.getBoundingClientRect();
      panel.style.left = `${Math.max(12, Math.min(innerWidth - rect.width - 12, button.right - rect.width))}px`;
      const above = Math.min(r.top, button.top) - rect.height - 10;
      panel.style.top = `${Math.max(12, above >= 12 ? above : Math.min(innerHeight - rect.height - 16, button.bottom + 10))}px`;
    }
    if (!panel.hidden) clampPanel();
  }
  function clampPanel() {
    fitPanelHeight();
    const r = panel.getBoundingClientRect();
    if (r.width > innerWidth - 24) panel.style.width = `${Math.max(1, innerWidth - 24)}px`;
    const bounds = panel.getBoundingClientRect();
    panel.style.left = `${Math.max(12, Math.min(bounds.left, innerWidth - bounds.width - 12))}px`;
    panel.style.top = `${Math.max(12, Math.min(bounds.top, innerHeight - bounds.height - 16))}px`;
  }
  function setPanelHeightLimit(height) {
    const minimum = Math.min(360, innerHeight - 32);
    panel.style.setProperty('--spark-height-limit', `${Math.max(minimum, height)}px`);
    panel.style.height = '';
  }
  function fitPanelHeight() {
    // Native resizing writes a fixed inline height. Keep it only while dragging;
    // afterward it is a preferred upper bound, so shorter content can shrink.
    const height = parseFloat(panel.style.height);
    if (!resizingPanel && Number.isFinite(height)) setPanelHeightLimit(height);
  }
  function resetPanel() { manualPosition = false; resizingPanel = false; panel.style.width = ''; panel.style.height = ''; panel.style.removeProperty('--spark-height-limit'); schedulePosition(); }
  function schedulePosition() { if (!positionFrame) positionFrame = requestAnimationFrame(position); }
  function discover() {
    if (destroyed || writing) return;
    const next = findEditor();
    if (next !== editor) {
      if (pending) cancel();
      editor = next; composer = editor?.closest(composerSelector) || null; ready = false;
      if (!panel.hidden) showStatus('输入框已切换。请重新增强当前草稿。', true);
      updateButtons();
    }
    const scope = editor ? `${route()}|${conversationKey(editor)}` : null;
    if (scope !== contextScope || scopeEditor !== editor) {
      if (historyPending) cancel();
      historyData = null; historyFailure = ''; historyAttempted = false; $('.history-preview').value = ''; $('.history-preview').hidden = true; $('.history-status').textContent = '增强时会读取当前聊天；不会沿用旧聊天背景。';
      contextScope = scope; scopeEditor = editor; contextReadNumber++; contextItems = []; replacementTarget = null;
      fileReplacements.clear(); annotationSupplements.clear(); $('.attachment-files').value = ''; $('.attachment-replacement').value = ''; renderContext([]); updateButtons();
    }
    stale(); reconcileToast();
    if (!editor) { placementReady = false; triggerHost.hidden = true; triggerHost.style.display = 'none'; return; }
    // The primary action becomes Stop during generation. Both states must reserve space.
    const action = [...composer.querySelectorAll('button')].find(button => button.getBoundingClientRect().width > 15 && (
      button.type === 'submit' || button.classList.contains('bg-composer-primary') ||
      /^(?:send(?: message)?|submit|stop(?: generating| response)?|发送(?:消息)?|提交|停止(?:生成)?)(?:\b|$|\s|（|\()/i.test(button.getAttribute('aria-label') || button.getAttribute('title') || '') ||
      (composer.matches('[data-request-input-activity-root]') && /^(发送|提交|Send|Submit)$/i.test(button.textContent.trim()))
    ));
    let anchor = action, container = anchor?.parentElement;
    while (container && composer.contains(container) && container !== composer) {
      const layout = getComputedStyle(container);
      if (['flex', 'inline-flex'].includes(layout.display) && layout.flexDirection.startsWith('row')) break;
      anchor = container; container = container.parentElement;
    }
    placementReady = !!action && !!container && container !== composer && composer.contains(container) && !editor.contains(container);
    if (!placementReady) {
      triggerHost.hidden = true; triggerHost.style.display = 'none'; triggerHost.remove();
      return; // No coordinate-based fallback: never cover another native control.
    }
    triggerHost.style.position = 'relative'; triggerHost.style.left = ''; triggerHost.style.top = '';
    if (triggerHost.parentElement !== container || triggerHost.nextSibling !== anchor) container.insertBefore(triggerHost, anchor);
    syncAppearance(action);
    schedulePosition();
  }
  async function generate() {
    flushSourceMutations(); syncSource();
    cancel(); ready = false;
    if (!editor?.isConnected) { updateButtons(); return showStatus('请先聚焦聊天输入框。', true); }
    snapshot = takeSnapshot();
    const text = $('.mode').value === 'reply' ? $('.reply-source').value : snapshot.text;
    $('.original').textContent = snapshot.text || '还没有输入内容'; $('.count').textContent = `${text.length.toLocaleString()} 字符`;
    const id = pending = `${Date.now()}-${++requestNumber}`;
    const job = activeGeneration = { id, revision: sourceRevision, source: currentSource(), snapshot };
    activeTiming = {started:performance.now(),uiMs:uiReadyMs}; $('.timing-view').hidden = true;
    panel.setAttribute('aria-busy', 'true'); showStatus('正在准备附件和当前对话背景…'); updateButtons();
    try {
      if (text.length > 20000) { cancel(); return showStatus('草稿超过 20,000 字符，请缩短后再增强。', true); }
      const historyTask = text.trim() && $('.include-history').checked ? readHistory(true) : Promise.resolve(null);
      const attachmentStarted = performance.now();
      const [items, background] = await Promise.all([refreshContext().then(items=>{if(generationIsCurrent(job)){activeTiming.attachmentMs=performance.now()-attachmentStarted;if(!items)cancel();}return items;}),historyTask]);
      if (!generationIsCurrent(job)) return;
      if (!items) { cancel(); return; }
      if (!text.trim()) { cancel(); return showStatus('可展开查看附件和注释；写下准备发送的文字后再增强。'); }
      const attachments = $('.include-attachments').checked ? items.map(item => ({ name: item.originalName ? (item.originalName + '（已补充：' + item.name + '）').slice(0,200) : item.name, type: item.type, ...(item.type === 'text' ? { text: item.text } : item.type === 'image' ? { dataUrl: item.dataUrl } : { reason: item.reason }) })) : [];
      showStatus('正在请求模型优化…');
      send({ type: 'ENHANCE', requestId: id, text, mode: $('.mode').value, attachments, ...($('.include-history').checked && background?.messages.length ? { contextId: background.contextId } : {}), scene: $('.scene').value, strength: $('.strength').value });
    } catch (error) { if (generationIsCurrent(job)) { cancel(); showStatus(error.message, true); } }
  }
  function syncMode() {
    const reply = $('.mode').value === 'reply'; $('.reply-source').hidden = !reply; $('.source-view').hidden = reply; $('.mode-help').hidden = !reply; $('.scene').disabled = $('.strength').disabled = reply;
    $('.head h2').textContent = reply ? '快速优化答复' : '增强提示词';
  }
  function open(quick = false) { const opened=performance.now(); discover(); if (!editor) return; if (quick || composer.matches('[data-request-input-activity-root]')) $('.mode').value = 'reply'; $('.reply-source').value = read(editor); syncMode(); panel.hidden = false; trigger.setAttribute('aria-expanded', 'true'); generate(); position(); $('.head').focus({ preventScroll: true }); requestAnimationFrame(()=>{uiReadyMs=performance.now()-opened;if(activeTiming)activeTiming.uiMs=uiReadyMs;}); }
  function close() { cancel(); panel.hidden = true; trigger.setAttribute('aria-expanded', 'false'); if (triggerHost.isConnected) trigger.focus({ preventScroll: true }); }
  async function replace(saved, text) {
    if (!matches(saved)) throw new Error('草稿或聊天已变化，已停止替换。');
    if (hasSpecialContent(saved.editor)) throw new Error('草稿含引用或特殊格式，请复制预览后手动粘贴，以保留原有内容。');
    const target = saved.editor;
    target.focus({ preventScroll: true });
    if (isTextControl(target)) target.setSelectionRange(0, target.value.length);
    else {
      const selection = window.getSelection(), range = document.createRange(); range.selectNodeContents(target);
      selection.removeAllRanges(); selection.addRange(range);
    }
    writing = true; updateButtons();
    try {
      if (!document.execCommand('insertText', false, text)) throw new Error('此编辑器未接受替换。请使用“复制”后手动粘贴。');
      const immediate = domText(target);
      await new Promise(resolve => setTimeout(resolve, 100));
      if (editor !== target || !target.isConnected || route() !== saved.route || domText(target) !== immediate) throw new Error('编辑期间输入框发生变化，已停止操作；请检查当前草稿。');
      if (read(target) !== text) {
        document.execCommand('undo');
        throw new Error(read(target) === saved.text ? '编辑器未完整接受增强稿，已恢复原文；请复制后手动粘贴。' : '编辑器转换了文本，请检查当前草稿。');
      }
      return takeSnapshot();
    } finally { observer.takeRecords(); writing = false; syncSource({ message: '草稿已更新，重新增强后可生成新的预览。' }); updateButtons(); }
  }
  function clearReplacementToast() {
    previous = null; $('.toast').hidden = true; $('.toast span').textContent = '';
    $('.undo').hidden = true; $('.undo').disabled = false; delete $('.toast').dataset.state;
  }
  function reconcileToast(edited = false) {
    if (!previous || writing) return;
    const after = previous.after;
    if (editor !== after.editor || composer !== after.composer || !after.editor.isConnected ||
        !after.composer.isConnected || route() !== after.route || conversationKey(after.editor) !== after.conversation) {
      clearReplacementToast(); return;
    }
    if (edited || !matches(after)) {
      previous = null; $('.undo').hidden = true; $('.undo').disabled = false;
      $('.toast span').textContent = '草稿或附件已变化，撤销替换已失效；未覆盖新内容。';
      $('.toast').dataset.state = 'invalidated';
    }
  }
  on(trigger, 'click', event => { if (event.isTrusted) panel.hidden ? open() : close(); });
  on($('.close[aria-label="关闭"]'), 'click', close);
  on($('.reset'), 'click', resetPanel);
  on($('.options-toggle'), 'click', () => { const open = $('.options-section').hidden; $('.options-section').hidden = !open; $('.options-toggle').setAttribute('aria-expanded', String(open)); schedulePosition(); });
  for (const details of [$('.source-view'), $('.context-view'), $('.history-view')]) on(details, 'toggle', schedulePosition);
  on($('.head'), 'dblclick', event => { if (!event.target.closest('button')) resetPanel(); });
  on($('.head'), 'pointerdown', event => {
    if (event.button !== 0 || event.target.closest('button')) return;
    const r = panel.getBoundingClientRect(); moving = { id: event.pointerId, x: event.clientX, y: event.clientY, left: r.left, top: r.top }; manualPosition = true; $('.head').setPointerCapture(event.pointerId); event.preventDefault();
  });
  on($('.head'), 'pointermove', event => { if (moving?.id !== event.pointerId) return; panel.style.left = `${moving.left + event.clientX - moving.x}px`; panel.style.top = `${moving.top + event.clientY - moving.y}px`; clampPanel(); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) on($('.head'), type, () => { moving = null; });
  on(panel, 'pointerdown', event => {
    const r = panel.getBoundingClientRect();
    if (event.clientX > r.right - 22 && event.clientY > r.bottom - 22) {
      manualPosition = true; resizingPanel = true;
      panel.style.removeProperty('--spark-height-limit'); panel.style.height = `${r.height}px`;
    }
  });
  for (const type of ['pointerup', 'pointercancel']) on(window, type, () => {
    if (!resizingPanel) return;
    resizingPanel = false; fitPanelHeight(); clampPanel(); schedulePosition();
  });
  on($('.head'), 'keydown', event => {
    if (event.target !== $('.head') || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault(); manualPosition = true; const r = panel.getBoundingClientRect(), step = event.shiftKey ? 40 : 10;
    const dx = event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0, dy = event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0;
    if (event.altKey) { panel.style.width = `${Math.max(Math.min(340,innerWidth-24),r.width+dx)}px`; if (dy) setPanelHeightLimit(r.height+dy); }
    else { panel.style.left = `${r.left+dx}px`; panel.style.top = `${r.top+dy}px`; } clampPanel();
  });
  const panelResize = new ResizeObserver(() => { if (!panel.hidden) { clampPanel(); schedulePosition(); } }); panelResize.observe(panel);
  on($('.regenerate'), 'click', event => { if (event.isTrusted) generate(); });
  on($('.cancel'), 'click', () => { cancel(); ready = false; showStatus('已取消，原始草稿未改变。'); updateButtons(); });
  for (const field of [$('.scene'), $('.strength')]) on(field, 'change', () => { cancel(); ready = false; showStatus('选项已更新，点击“优化预览”应用。'); updateButtons(); });
  on($('.mode'), 'change', () => { if ($('.mode').value === 'reply') $('.reply-source').value = editor?.isConnected ? read(editor) : ''; syncMode(); syncSource({ message: '模式已切换，点击“优化预览”继续。' }); updateButtons(); schedulePosition(); });
  on($('.reply-source'), 'input', () => { syncSource({ force: true, message: '答复已修改，请重新增强。' }); });
  on($('.include-attachments'), 'change', () => { invalidateContext(); renderContext(contextItems); });
  on($('.attachment-files'), 'change', () => { invalidateContext(); refreshContext(); });
  on($('.attachment-replacement'), 'change', () => { const file = $('.attachment-replacement').files?.[0]; if (file && replacementTarget) { fileReplacements.set(replacementTarget, file); invalidateContext(); refreshContext(); } $('.attachment-replacement').value = ''; replacementTarget = null; });
  on($('.add-attachments'), 'click', () => $('.attachment-files').click());
  on($('.refresh-attachments'), 'click', () => refreshContext());
  on($('.history-read'), 'click', event => {
    if (!event.isTrusted) return;
    discover(); cancel(); ready = false;
    showStatus('正在读取当前对话记录…');
    readHistory();
  });
  on($('.include-history'), 'change', () => { cancel(); ready = false; showStatus('上下文引用已更新，请重新增强。'); updateButtons(); });
  on(preview, 'input', updateButtons);
  on($('.apply'), 'click', async event => {
    if (!event.isTrusted || $('.apply').disabled) return;
    try {
      const before = snapshot, after = await replace(before, preview.value);
      previous = { before, after }; panel.hidden = true; trigger.setAttribute('aria-expanded', 'false');
      $('.toast span').textContent = '已替换草稿，尚未发送'; $('.undo').hidden = false; $('.undo').disabled = false; $('.toast').hidden = false; $('.toast').dataset.state = 'replaced';
    } catch (error) { reconcileToast(); showStatus(error.message, true); }
  });
  on($('.undo'), 'click', async event => {
    if (!event.isTrusted || !previous || writing) return;
    const operation = previous;
    $('.undo').disabled = true;
    try {
      if (!matches(operation.after)) throw new Error('草稿或聊天已变化，已停止撤销，避免覆盖新内容。');
      await replace(operation.after, operation.before.text);
      clearReplacementToast();
    } catch (error) {
      const retryable = previous === operation && matches(operation.after);
      if (!retryable) previous = null;
      $('.toast span').textContent = `撤销失败：${error.message}`;
      $('.toast').dataset.state = 'undo-error'; $('.toast').hidden = false;
      $('.undo').hidden = !retryable; $('.undo').disabled = false;
    }
  });
  on($('.dismiss'), 'click', clearReplacementToast);
  on($('.copy'), 'click', async () => {
    try { await navigator.clipboard.writeText(preview.value); showStatus('增强稿已复制。'); }
    catch { preview.focus(); preview.select(); showStatus('请按 Ctrl+C 复制已选中的增强稿。'); }
  });
  for (const type of ['keydown', 'keyup', 'input', 'beforeinput']) on(root, type, event => { event.stopPropagation(); if (type === 'keydown' && event.key === 'Escape') close(); });
  on(document, 'focusin', () => { if (!writing) discover(); });
  on(document, 'input', event => { if (!writing && editor && (event.target === editor || editor.contains(event.target))) syncSource({ force: true }); });
  on(document, 'input', event => { if (!writing && previous && (event.target === previous.after.editor || previous.after.editor.contains(event.target))) reconcileToast(true); });
  on(document, 'keydown', event => { if (event.isTrusted && event.ctrlKey && event.shiftKey && ['KeyE','KeyQ'].includes(event.code) && !event.isComposing && editor && (event.target === editor || editor.contains(event.target))) { event.preventDefault(); event.stopPropagation(); open(event.code === 'KeyQ'); } }, { capture: true });
  on(window, 'resize', schedulePosition);
  on(document, 'scroll', schedulePosition, { capture: true, passive: true });
  const observer = new MutationObserver(records => { observeSourceMutations(records); if (!discoveryTimer) discoveryTimer = setTimeout(() => { discoveryTimer = null; discover(); }, 160); });
  observer.observe(document.documentElement, { childList: true, characterData: true, subtree: true });
  const interval = setInterval(() => { discover(); $('.status').dataset.elapsed = (pending || historyPending) && activeTiming ? `${Math.floor((performance.now()-activeTiming.started)/1000)} 秒` : ''; }, 1000);
  globalThis[KEY] = {
    version: VERSION,
    contextIdentity() { return editor?.isConnected && eligible(editor) && composer?.isConnected && composer.closest('[data-app-shell-active-page="false"]') === null ? getComposerThreadIdentity(composer) : null; },
    deliverContext: finishHistory,
    deliver(message) {
      if (message?.requestId !== pending) return;
      const job = activeGeneration;
      if (!generationIsCurrent(job)) return;
      activeGeneration = null;
      pending = null; panel.setAttribute('aria-busy', 'false');
      if (activeTiming) { const parts = message.result?.timings || message.timings || {}; for (const key of ['configMs','modelMs']) if(Number.isFinite(parts[key])) activeTiming[key]=parts[key]; renderTiming(); }
      if (message.error) { ready = false; showStatus(message.error, true); }
      else if (typeof message.result?.text === 'string' && message.result.text.trim() && message.result.text.length <= 40000) {
        preview.value = message.result.text; ready = true;
        showStatus('');
      } else { ready = false; showStatus('模型没有返回有效内容，请重试。', true); }
      updateButtons(); schedulePosition();
    },
    failPending(error) { if (pending) this.deliver({ requestId: pending, error }); },
    status() { return { version: VERSION, editorFound: !!editor?.isConnected, buttonVisible: triggerHost.isConnected && !triggerHost.hidden && triggerHost.style.visibility !== 'hidden', panelOpen: !panel.hidden, pending: !!pending, replacementBlockReason: panel.hidden ? null : replacementReason() }; },
    destroy() {
      destroyed = true; historyData = null; contextReadNumber++; contextItems = []; fileReplacements.clear(); annotationSupplements.clear(); cancel(); observer.disconnect(); panelResize.disconnect(); clearInterval(interval); clearTimeout(discoveryTimer); cancelAnimationFrame(positionFrame);
      for (const dispose of disposers) dispose(); host.remove(); triggerHost.remove(); snapshot = previous = null; delete globalThis[KEY];
    }
  };
  discover();
})();
