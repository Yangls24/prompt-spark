(() => {
  'use strict';
  const KEY = '__PROMPT_SPARK_DESKTOP__', VERSION = '0.2.0';
  if (globalThis[KEY]) return;
  const request = globalThis.__promptSparkDesktopRequest;
  if (typeof request !== 'function') return;
  const spark = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m12 3 2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6L12 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m20 2 .6 1.4L22 4l-1.4.6L20 6l-.6-1.4L18 4l1.4-.6L20 2Z" fill="currentColor"/></svg>';
  const composerSelector = '[data-testid="composer"],.composer-surface-chrome,[class*="ComposerLayoutRoot"],[data-composer-placement="thread"],[data-thread-find-composer],[data-prompt-spark-composer]';
  const style = `
:host{all:initial;font:13px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei",sans-serif;color:#30322b;color-scheme:light dark}*{box-sizing:border-box}button,textarea,select{font:inherit}button{cursor:pointer;border:0}button:disabled{opacity:.4;cursor:default}button:focus-visible,textarea:focus-visible,select:focus-visible{outline:2px solid #8c9b6b;outline-offset:3px}[hidden]{display:none!important}svg{width:22px;height:22px;display:block}
.star{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;color:#353b2d;background:#eef0e7;position:relative;border:1px solid #dfe3d4;transition:background .15s}.star:hover{background:#dfe7cf}.star:hover:after{content:'增强提示词';position:absolute;bottom:42px;padding:5px 9px;background:#30382a;color:#fff;font-size:11px;white-space:nowrap;border-radius:7px;pointer-events:none}
.panel{position:fixed;pointer-events:auto;z-index:2147483646;width:430px;max-width:calc(100vw - 24px);max-height:calc(100vh - 32px);overflow:auto;padding:21px;border:1px solid #dfe2d3;border-radius:18px;background:#fafbf6;color:#30362a;box-shadow:0 16px 70px #17200d29;letter-spacing:normal;text-align:left}.head{display:flex;align-items:center;gap:10px}.mark{display:grid;place-items:center;width:31px;height:31px;border-radius:9px;background:#e6ebd9}.head h2{font-size:16px;font-weight:650;flex:1;margin:0}.close{width:28px;height:28px;border-radius:7px;font-size:22px;background:none;color:#7b826e}.sub{margin:4px 0 18px 41px;font-size:11px;color:#859074}.row{display:flex;gap:10px;margin-bottom:16px}.field{flex:1;font-size:10px;color:#7f8a6f}.field select{display:block;width:100%;margin-top:5px;padding:8px 9px;border:1px solid #dce2ce;border-radius:9px;color:#465139;background:#fff;font-size:12px}.label{display:flex;align-items:center;justify-content:space-between;font-size:10px;color:#7e8a6f;margin-bottom:6px}.badge{border-radius:12px;background:#edf1e2;color:#70804e;padding:1px 7px;font-size:9px}.original{max-height:74px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 14px;padding:10px 12px;border-radius:9px;border:1px solid #e2e7d6;background:#f1f4e9;color:#717e5f;font-size:11px}.preview{width:100%;min-height:172px;max-height:34vh;display:block;resize:vertical;padding:12px;border:1px solid #d8e0c8;border-radius:10px;background:#fff;color:#3d4930;line-height:1.8;font-size:12px}.status{font-size:10px;line-height:1.7;color:#7e8b6c;min-height:34px;margin:10px 0}.status.error{color:#ad4d3b}.actions{display:flex;gap:8px}.btn{border-radius:8px;padding:10px 12px;font-size:11px;background:#edf1e4;color:#606e4b;white-space:nowrap}.primary{flex:1;background:#35452b;color:#fff}.primary:hover{background:#4a5e39}.footer{display:flex;justify-content:space-between;gap:8px;margin-top:15px;padding-top:12px;border-top:1px solid #e2e8d8;color:#98a187;font-size:9px}.toast{position:fixed;pointer-events:auto;z-index:2147483646;bottom:22px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:16px;max-width:calc(100vw - 24px);padding:11px 16px;border:1px solid #dfe5d1;border-radius:11px;background:#fafbf6;color:#626f50;box-shadow:0 6px 30px #0002;font-size:11px}.link{background:none;color:#728552;padding:2px;font-size:11px}.trigger-fallback{position:fixed;z-index:2147483645;pointer-events:auto}
@media(prefers-color-scheme:dark){.panel,.toast{background:#22271e;border-color:#48523c;color:#e2ead8}.star{background:#303b27;border-color:#536046;color:#d4e0c2}.star:hover{background:#455535}.mark,.badge{background:#36452b;color:#bbd09d}.field select,.preview{background:#171d12;border-color:#4a593a;color:#d6e2c7}.original,.btn{background:#2e3925;border-color:#46563a;color:#b3c59c}.primary{background:#b6cb95;color:#253718}.primary:hover{background:#cedeaf}.sub,.status,.field,.label{color:#98ab82}.footer{border-color:#3c4931}.status.error{color:#ffa48c}.link{color:#b4ca94}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`;
  const host = document.createElement('div'); host.id = 'prompt-spark-desktop-panel';
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483646';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>${style}</style><section class="panel" hidden role="dialog" aria-label="增强提示词" aria-modal="false">
<div class="head"><span class="mark">${spark}</span><h2>增强提示词</h2><button class="close" type="button" aria-label="关闭">×</button></div><p class="sub">让想法更清楚，保留你的原意。</p>
<div class="row"><label class="field">使用场景<select class="scene"><option value="auto">自动识别</option><option value="general">通用</option><option value="writing">写作表达</option><option value="coding">编程开发</option><option value="learning">学习理解</option><option value="analysis">分析研究</option></select></label><label class="field">增强程度<select class="strength"><option value="concise">轻量补充</option><option value="balanced" selected>适度增强</option><option value="detailed">更完整</option></select></label></div>
<div class="label"><span>原始输入</span><span class="count"></span></div><p class="original"></p><label class="label" for="spark-desktop-preview"><span>增强预览 · 可编辑</span><span class="badge">自己的模型 API</span></label><textarea class="preview" id="spark-desktop-preview" spellcheck="false" placeholder="正在整理你的想法…"></textarea>
<p class="status" role="status" aria-live="polite"></p><div class="actions"><button class="btn regenerate" type="button">重新增强</button><button class="btn copy" type="button" disabled>复制</button><button class="btn primary apply" type="button" disabled>替换输入框 ↗</button><button class="btn cancel" type="button" hidden>取消</button></div><div class="footer"><span>只处理当前草稿 · 不会自动发送</span><span>Prompt Spark</span></div></section>
<div class="toast" role="status" hidden><span></span><button class="link undo" type="button">撤销替换</button><button class="link dismiss" type="button" aria-label="关闭提示">×</button></div>`;
  document.documentElement.append(host);
  const $ = selector => root.querySelector(selector);
  const panel = $('.panel'), preview = $('.preview');
  const triggerHost = document.createElement('span'); triggerHost.id = 'prompt-spark-desktop-button';
  triggerHost.style.cssText = 'display:inline-flex;flex:0 0 auto;align-items:center;align-self:center;vertical-align:middle;margin:0 5px;position:relative;z-index:10';
  const triggerRoot = triggerHost.attachShadow({ mode: 'open' });
  triggerRoot.innerHTML = `<style>${style}</style><button type="button" class="star" aria-label="增强提示词" aria-expanded="false">${spark}</button>`;
  const trigger = triggerRoot.querySelector('button');
  let editor = null, composer = null, snapshot = null, previous = null, pending = null, ready = false, writing = false;
  let destroyed = false, discoveryTimer = null, positionFrame = 0, requestNumber = 0;
  const disposers = [];
  function on(node, name, callback, options) { node.addEventListener(name, callback, options); disposers.push(() => node.removeEventListener(name, callback, options)); }
  function route() { return location.pathname + location.search + location.hash; }
  function conversationKey(el) {
    const parts = [];
    for (let node = el, level = 0; node && level < 14; node = node.parentElement, level++) {
      for (const name of ['data-thread-id', 'data-conversation-id', 'data-above-composer-conversation-id', 'data-app-shell-active-page']) {
        if (node.hasAttribute(name)) parts.push(`${name}:${node.getAttribute(name)}`);
      }
    }
    return parts.join('|');
  }
  function domText(el) {
    if (el instanceof HTMLTextAreaElement) return el.value;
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
    if (el instanceof HTMLTextAreaElement) return el.value;
    // ProseMirror's canonical document avoids browser-dependent innerText paragraph gaps.
    const doc = el.pmViewDesc?.node;
    if (doc?.type?.name === 'doc' && typeof doc.textBetween === 'function' && !hasSpecialContent(el)) return doc.textBetween(0, doc.content.size, '\n', leaf => leaf.type.name === 'hard_break' ? '\n' : '');
    return domText(el);
  }
  function visible(el) { const r = el.getBoundingClientRect(); return r.width > 80 && r.height > 16 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && !el.closest('[hidden],[inert],[aria-hidden="true"]'); }
  function eligible(el) { return el instanceof Element && !host.contains(el) && !triggerHost.contains(el) && !el.disabled && !el.readOnly && visible(el) && el.closest(composerSelector) && !el.closest('[data-app-shell-active-page="false"]'); }
  function findEditor() {
    const candidates = [...document.querySelectorAll('textarea,[contenteditable="true"], [contenteditable="plaintext-only"]')].filter(eligible);
    const focused = candidates.find(el => el === document.activeElement || el.contains(document.activeElement));
    if (focused) return focused;
    return candidates.length === 1 ? candidates[0] : null;
  }
  function takeSnapshot() {
    return { editor, composer, text: read(editor), html: editor instanceof HTMLTextAreaElement ? null : editor.innerHTML, route: route(), conversation: conversationKey(editor) };
  }
  function matches(saved) {
    return !!saved && saved.editor.isConnected && saved.composer.isConnected && saved.route === route() &&
      editor === saved.editor && composer === saved.composer && eligible(saved.editor) && conversationKey(saved.editor) === saved.conversation && read(saved.editor) === saved.text &&
      (saved.html === null || saved.editor.innerHTML === saved.html);
  }
  function hasSpecialContent(el) {
    if (el instanceof HTMLTextAreaElement) return false;
    if (el.querySelector('[contenteditable="false"],a,img,video,audio,pre,code,strong,b,em,i,blockquote,ul,ol,table,[data-type="mention"]')) return true;
    let special = false;
    el.pmViewDesc?.node?.descendants(node => {
      if ((node.isInline && !node.isText && node.type.name !== 'hard_break') || node.marks?.length) special = true;
    });
    return special;
  }
  function showStatus(message, error = false) { $('.status').textContent = message; $('.status').classList.toggle('error', error); }
  function updateButtons() {
    $('.apply').disabled = writing || !!pending || !ready || !preview.value.trim() || !matches(snapshot) || hasSpecialContent(snapshot.editor);
    $('.copy').disabled = !ready || !!pending || !preview.value.trim();
    $('.regenerate').disabled = !!pending || writing;
    $('.cancel').hidden = !pending;
  }
  function send(payload) { try { request(JSON.stringify(payload)); } catch { showStatus('辅助程序连接已断开，请从 Prompt Spark 入口重新启动。', true); } }
  function cancel() {
    if (pending) send({ type: 'CANCEL', requestId: pending });
    pending = null; panel.setAttribute('aria-busy', 'false'); updateButtons();
  }
  function stale() { if (!panel.hidden && snapshot && !matches(snapshot) && !writing) { showStatus('草稿或当前聊天已变化。请重新增强，以免覆盖你的修改。', true); updateButtons(); } }
  function position() {
    positionFrame = 0;
    if (!editor?.isConnected || !visible(editor)) { triggerHost.hidden = true; stale(); return; }
    triggerHost.hidden = false;
    const r = editor.getBoundingClientRect();
    if (triggerHost.classList.contains('trigger-fallback')) {
      triggerHost.style.left = `${Math.max(8, Math.min(innerWidth - 48, r.right - 42))}px`;
      triggerHost.style.top = `${Math.max(8, Math.min(innerHeight - 42, r.bottom + 8))}px`;
    }
    if (!panel.hidden) {
      const rect = panel.getBoundingClientRect(), button = triggerHost.getBoundingClientRect();
      panel.style.left = `${Math.max(12, Math.min(innerWidth - rect.width - 12, button.right - rect.width))}px`;
      const above = Math.min(r.top, button.top) - rect.height - 10;
      panel.style.top = `${Math.max(12, above >= 12 ? above : Math.min(innerHeight - rect.height - 16, button.bottom + 10))}px`;
    }
  }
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
    if (!editor) { triggerHost.hidden = true; return; }
    const sendButton = [...composer.querySelectorAll('button')].find(button => button.getBoundingClientRect().width > 15 && /^(?:send|send message|submit|发送|发送消息|提交)(?:\b|$|\s|（|\()/i.test(button.getAttribute('aria-label') || button.getAttribute('title') || ''));
    if (sendButton?.parentElement && sendButton.parentElement !== editor && !editor.contains(sendButton)) {
      triggerHost.classList.remove('trigger-fallback');
      triggerHost.style.position = 'relative'; triggerHost.style.left = ''; triggerHost.style.top = '';
      if (triggerHost.parentElement !== sendButton.parentElement || triggerHost.nextSibling !== sendButton) sendButton.parentElement.insertBefore(triggerHost, sendButton);
    } else {
      triggerHost.classList.add('trigger-fallback'); triggerHost.style.position = 'fixed';
      if (triggerHost.parentElement !== document.documentElement) document.documentElement.append(triggerHost);
    }
    stale(); schedulePosition();
  }
  function generate() {
    cancel(); ready = false; preview.value = '';
    if (!editor?.isConnected) { updateButtons(); return showStatus('请先聚焦聊天输入框。', true); }
    snapshot = takeSnapshot();
    $('.original').textContent = snapshot.text || '还没有输入内容'; $('.count').textContent = `${snapshot.text.length.toLocaleString()} 字符`;
    if (!snapshot.text.trim()) { updateButtons(); return showStatus('先在聊天输入框写下想法，再点击星光。'); }
    if (snapshot.text.length > 20000) { updateButtons(); return showStatus('草稿超过 20,000 字符，请缩短后再增强。', true); }
    pending = `${Date.now()}-${++requestNumber}`;
    panel.setAttribute('aria-busy', 'true'); showStatus('正在调用你配置的模型…原始草稿会保留。'); updateButtons();
    send({ type: 'ENHANCE', requestId: pending, text: snapshot.text, scene: $('.scene').value, strength: $('.strength').value });
  }
  function open() { if (!editor) return; panel.hidden = false; trigger.setAttribute('aria-expanded', 'true'); generate(); position(); $('.close').focus({ preventScroll: true }); }
  function close() { cancel(); panel.hidden = true; trigger.setAttribute('aria-expanded', 'false'); if (triggerHost.isConnected) trigger.focus({ preventScroll: true }); }
  async function replace(saved, text) {
    if (!matches(saved)) throw new Error('草稿或聊天已变化，已停止替换。');
    if (hasSpecialContent(saved.editor)) throw new Error('草稿含引用或特殊格式，请复制预览后手动粘贴，以保留原有内容。');
    const target = saved.editor;
    target.focus({ preventScroll: true });
    if (target instanceof HTMLTextAreaElement) target.setSelectionRange(0, target.value.length);
    else {
      const selection = window.getSelection(), range = document.createRange(); range.selectNodeContents(target);
      selection.removeAllRanges(); selection.addRange(range);
    }
    writing = true; updateButtons();
    try {
      if (!document.execCommand('insertText', false, text)) throw new Error('此编辑器未接受替换。请使用“复制”后手动粘贴。');
      const immediate = domText(target);
      await new Promise(resolve => setTimeout(resolve, 100));
      if (editor !== target || !target.isConnected || route() !== saved.route || domText(target) !== immediate) throw new Error('编辑期间输入框发生变化，已停止操作；原文仍保留在面板中。');
      if (read(target) !== text) {
        document.execCommand('undo');
        throw new Error(read(target) === saved.text ? '编辑器未完整接受增强稿，已恢复原文；请复制后手动粘贴。' : '编辑器转换了文本，请检查草稿；原文仍保留在面板中。');
      }
      return takeSnapshot();
    } finally { writing = false; updateButtons(); }
  }
  on(trigger, 'click', event => { if (event.isTrusted) panel.hidden ? open() : close(); });
  on($('.close'), 'click', close);
  on($('.regenerate'), 'click', event => { if (event.isTrusted) generate(); });
  on($('.cancel'), 'click', () => { cancel(); ready = false; showStatus('已取消，原始草稿未改变。'); updateButtons(); });
  for (const field of [$('.scene'), $('.strength')]) on(field, 'change', () => { cancel(); ready = false; showStatus('选项已更新，请点击“重新增强”。'); updateButtons(); });
  on(preview, 'input', updateButtons);
  on($('.apply'), 'click', async event => {
    if (!event.isTrusted || $('.apply').disabled) return;
    try {
      const before = snapshot, after = await replace(before, preview.value);
      previous = { before, after }; panel.hidden = true; trigger.setAttribute('aria-expanded', 'false');
      $('.toast span').textContent = '已替换草稿，尚未发送'; $('.undo').hidden = false; $('.toast').hidden = false;
    } catch (error) { showStatus(error.message, true); }
  });
  on($('.undo'), 'click', async event => {
    if (!event.isTrusted || !previous || writing) return;
    try {
      if (!matches(previous.after)) throw new Error('草稿或聊天已变化，已停止撤销，避免覆盖新内容。');
      await replace(previous.after, previous.before.text);
      previous = null; $('.toast span').textContent = '已恢复原始草稿'; $('.undo').hidden = true;
    } catch (error) { $('.toast span').textContent = error.message; }
  });
  on($('.dismiss'), 'click', () => { $('.toast').hidden = true; });
  on($('.copy'), 'click', async () => {
    try { await navigator.clipboard.writeText(preview.value); showStatus('增强稿已复制。'); }
    catch { preview.focus(); preview.select(); showStatus('请按 Ctrl+C 复制已选中的增强稿。'); }
  });
  for (const type of ['keydown', 'keyup', 'input', 'beforeinput']) on(root, type, event => { event.stopPropagation(); if (type === 'keydown' && event.key === 'Escape') close(); });
  on(document, 'focusin', () => { if (!writing) discover(); });
  on(document, 'input', event => { if (!writing && editor && (event.target === editor || editor.contains(event.target))) stale(); });
  on(document, 'keydown', event => { if (event.isTrusted && event.ctrlKey && event.shiftKey && event.code === 'KeyE' && !event.isComposing && editor && (event.target === editor || editor.contains(event.target))) { event.preventDefault(); event.stopPropagation(); open(); } });
  on(window, 'resize', schedulePosition);
  on(document, 'scroll', schedulePosition, { capture: true, passive: true });
  const observer = new MutationObserver(() => { if (!discoveryTimer) discoveryTimer = setTimeout(() => { discoveryTimer = null; discover(); }, 160); });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  const interval = setInterval(discover, 1000);
  globalThis[KEY] = {
    version: VERSION,
    deliver(message) {
      if (message?.requestId !== pending) return;
      pending = null; panel.setAttribute('aria-busy', 'false');
      if (message.error) { ready = false; showStatus(message.error, true); }
      else if (typeof message.result?.text === 'string' && message.result.text.trim() && message.result.text.length <= 40000) {
        preview.value = message.result.text; ready = true;
        if (!matches(snapshot)) showStatus('草稿或聊天已变化。请重新增强后再替换。', true);
        else if (hasSpecialContent(snapshot.editor)) showStatus('草稿含引用或特殊格式。请复制增强稿后手动粘贴，保留原有内容。');
        else showStatus('请检查增强稿，可继续编辑，再替换到输入框。');
      } else { ready = false; showStatus('模型没有返回有效内容，请重试。', true); }
      updateButtons(); schedulePosition();
    },
    status() { return { version: VERSION, editorFound: !!editor?.isConnected, buttonVisible: triggerHost.isConnected && !triggerHost.hidden, panelOpen: !panel.hidden, pending: !!pending }; },
    destroy() {
      destroyed = true; cancel(); observer.disconnect(); clearInterval(interval); clearTimeout(discoveryTimer); cancelAnimationFrame(positionFrame);
      for (const dispose of disposers) dispose(); host.remove(); triggerHost.remove(); snapshot = previous = null; delete globalThis[KEY];
    }
  };
  discover();
})();
