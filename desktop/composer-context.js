/** Read only attachment components inside the active composer; never render/call React props. */
export function getComposerThreadIdentity(composer) {
  if (!composer) return null;
  const uuid = /^[0-9a-f-]{36}$/i, ids = new Set();
  const direct = composer.getAttribute('data-thread-id') || composer.getAttribute('data-conversation-id');
  if (uuid.test(direct || '')) ids.add(direct);
  const active = composer.closest('[data-app-shell-active-page="true"]') || composer;
  const key = Object.keys(composer).find(name => name.startsWith('__reactFiber$'));
  for (let fiber = key ? composer[key] : null, count = 0; fiber && count < 60; fiber = fiber.return, count++) {
    if (fiber.stateNode instanceof Element && !active.contains(fiber.stateNode)) break;
    for (const name of ['threadId','conversationId']) { const id = fiber.memoizedProps?.[name]; if (typeof id === 'string' && uuid.test(id)) ids.add(id); }
    if (fiber.stateNode === active) break;
  }
  return ids.size === 1 ? [...ids][0] : null;
}
export function readComposerContext(composer) {
  if (!composer) return [];
  const selector = '[data-attachment],.composer-attachment-surface,[data-testid*="attachment"],[data-response-annotation]';
  const nodes = [...composer.querySelectorAll(selector)].filter(node => {
    const parent = node.parentElement?.closest(selector);
    return !parent || !composer.contains(parent);
  });
  const records = [], seen = new Set();
  function annotations(values, node, matched) {
    if (!Array.isArray(values)) return false;
    let found = false;
    for (const value of values.slice(0, 80)) {
      if (!value || typeof value.text !== 'string' || (value.annotation !== undefined && value.annotation !== null && typeof value.annotation !== 'string')) continue;
      const key = `annotation:${typeof value.id === 'string' ? value.id : JSON.stringify([value.text, value.annotation])}`;
      matched.add(key);
      if (!seen.has(key)) { seen.add(key); records.push({ kind: 'annotation', sourceId: key, node, name: `注释 ${records.filter(item => item.kind === 'annotation').length + 1}`, quote: value.text, comment: value.annotation || '' }); }
      found = true;
    }
    return found;
  }
  nodes.forEach((node, index) => {
    const label = node.getAttribute('data-filename') || node.getAttribute('aria-label') || node.textContent.trim() || '当前附件';
    let annotation = node.hasAttribute('data-response-annotation') || /^\s*(?:\d+\s*条(?:注释|评论)|\d+\s*(?:annotations?|comments?))(?:\s|$|[·×:：])/i.test(label), found = false, file = null, name = null, text = null;
    let declaredCount = 0;
    const matched = new Set();
    const key = Object.keys(node).find(key => key.startsWith('__reactFiber$'));
    // Stop at the composer boundary. Never inspect state stores, hooks, siblings or conversation props.
    for (let fiber = key ? node[key] : null, depth = 0; fiber && depth < 18; fiber = fiber.return, depth++) {
      if (fiber.stateNode instanceof Element && !composer.contains(fiber.stateNode)) break;
      const props = fiber.memoizedProps;
      if (!props || typeof props !== 'object') continue;
      if (props.attachmentKind === 'annotation' || props.attachmentKind === 'comment') { annotation = true; if (Number.isSafeInteger(props.count)) declaredCount = props.count; }
      if (annotation && (annotations(props.annotations, node, matched) || annotations(props.responseTextAnnotations, node, matched))) found = true;
      const candidate = props.file instanceof File ? props.file : props.attachment instanceof File ? props.attachment : props.attachment?.file;
      if (candidate instanceof File) file = candidate;
      if (props.attachment?.type === 'text' && typeof props.attachment.text === 'string') { text = props.attachment.text; name = props.attachment.name; }
      if (fiber.stateNode === composer) break;
    }
    // Explicit DOM fields support native integrations without React internals.
    const quote = node.querySelector('[data-annotation-quote]')?.textContent;
    const comment = node.querySelector('[data-annotation-comment]')?.textContent;
    if (annotation && !found && (quote !== undefined || comment !== undefined)) found = annotations([{ id: node.getAttribute('data-response-annotation') || undefined, text: quote || '', annotation: comment || '' }], node, matched);
    if (found) {
      if (declaredCount > matched.size) records.push({ kind: 'annotation', sourceId: `annotation-gap:${index}`, node, name: `${declaredCount - matched.size} 条注释（正文缺失）`, reason: '已读取部分注释，其余注释正文未由客户端提供。请核对原生注释或补充缺失正文。' });
      return;
    }
    if (annotation) {
      const count = declaredCount || Number(label.match(/\d+/)?.[0]) || 1;
      records.push({ kind: 'annotation', sourceId: `annotation-gap:${index}`, node, name: `${count} 条注释`, declaredCount: count, reason: '只能读取注释数量，客户端未暴露选中文字和注释正文。请展开原生注释核对，或在下方补充注释内容；无需上传“注释文件”。' });
    } else if (!node.querySelector('img') && !node.matches('img')) {
      records.push({ kind: 'file', sourceId: `file:${index}:${label.slice(0, 200)}`, node, name: typeof name === 'string' ? name.slice(0, 200) : label.slice(0, 200), file, text: text ?? node.getAttribute('data-attachment-text') });
    }
  });
  return records;
}
