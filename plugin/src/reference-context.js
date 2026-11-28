export function validateReferenceContext(value) {
  if (value === undefined || value === null) return null;
  if (!value || typeof value !== 'object' || !Array.isArray(value.messages) || value.messages.length > 24 || typeof value.scope !== 'string' || value.scope.length > 500) throw new Error('对话上下文格式无效。');
  let size = 0;
  const messages = value.messages.map(message => {
    if (!message || !['user','assistant'].includes(message.role) || typeof message.text !== 'string' || !message.text.trim()) throw new Error('上下文只接受可见的用户与助手文字。');
    size += message.text.length;
    if (size > 24000) throw new Error('对话上下文最多 24,000 字符，请减少引用。');
    return { role: message.role, text: message.text };
  });
  return { scope: value.scope, messages };
}
